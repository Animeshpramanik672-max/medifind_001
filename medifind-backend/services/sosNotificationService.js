const EmergencyNotification = require('../models/EmergencyNotification');
const { transporter } = require('../config/mailer');

const isTwilioSmsConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );

const isTwilioWhatsAppConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_NUMBER
  );

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const isAmbulanceProviderConfigured = () =>
  Boolean(process.env.AMBULANCE_PROVIDER_API_URL && process.env.AMBULANCE_PROVIDER_API_KEY);

const getIntegrationCapabilities = () => ({
  smsGateway: isTwilioSmsConfigured(),
  whatsappGateway: isTwilioWhatsAppConfigured(),
  emailGateway: isSmtpConfigured(),
  ambulanceProviderApi: isAmbulanceProviderConfigured(),
  ambulanceProviderName: process.env.AMBULANCE_PROVIDER_NAME || null,
});

const logNotification = async ({
  sosRequestId,
  emergencyId,
  recipientType,
  recipientName = '',
  recipientTarget = '',
  channel,
  status,
  message = '',
  providerResponse = '',
  errorMessage = '',
}) => {
  try {
    const doc = await EmergencyNotification.create({
      sosRequestId,
      emergencyId,
      recipientType,
      recipientName,
      recipientTarget,
      channel,
      status,
      message,
      providerResponse,
      errorMessage,
    });
    return doc;
  } catch (err) {
    console.error('[SOSNotification] Failed to persist notification log:', err.message);
    return null;
  }
};

const sendTwilioMessage = async ({ to, body, isWhatsApp = false }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = isWhatsApp
    ? `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER.replace(/^whatsapp:/, '')}`
    : process.env.TWILIO_PHONE_NUMBER;
  const target = isWhatsApp ? `whatsapp:${to.replace(/^whatsapp:/, '')}` : to;

  const params = new URLSearchParams({ To: target, From: from, Body: body });
  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Twilio error (${res.status})`);
  }
  return data.sid || 'sent';
};

/**
 * Notify patient emergency contact if phone/email exists and not in test mode.
 */
const notifyEmergencyContact = async ({ sosRequest, contact }) => {
  if (!contact || (!contact.phone && !contact.email)) {
    return { notified: false, status: 'not_applicable', logs: [] };
  }

  const logs = [];
  const mapsUrl = sosRequest.location?.googleMapsUrl || '';
  const bodyText = `MediFind Emergency Alert (${sosRequest.emergencyId}): ${sosRequest.patientDetails?.name} requested ${sosRequest.emergencyLabel}. Location: ${sosRequest.location?.address || 'GPS shared'} ${mapsUrl}`;

  if (sosRequest.isTestMode) {
    const log = await logNotification({
      sosRequestId: sosRequest._id,
      emergencyId: sosRequest.emergencyId,
      recipientType: 'emergency_contact',
      recipientName: contact.name,
      recipientTarget: contact.phone || contact.email,
      channel: 'sms',
      status: 'test_mode_suppressed',
      message: bodyText,
    });
    if (log) logs.push(log);
    return { notified: false, status: 'test_mode_suppressed', logs };
  }

  let anyDelivered = false;
  let configuredAny = false;

  if (contact.phone && isTwilioSmsConfigured()) {
    configuredAny = true;
    try {
      const sid = await sendTwilioMessage({ to: contact.phone, body: bodyText });
      anyDelivered = true;
      const log = await logNotification({
        sosRequestId: sosRequest._id,
        emergencyId: sosRequest.emergencyId,
        recipientType: 'emergency_contact',
        recipientName: contact.name,
        recipientTarget: contact.phone,
        channel: 'sms',
        status: 'sent',
        message: bodyText,
        providerResponse: sid,
      });
      if (log) logs.push(log);
    } catch (err) {
      const log = await logNotification({
        sosRequestId: sosRequest._id,
        emergencyId: sosRequest.emergencyId,
        recipientType: 'emergency_contact',
        recipientName: contact.name,
        recipientTarget: contact.phone,
        channel: 'sms',
        status: 'failed',
        message: bodyText,
        errorMessage: err.message,
      });
      if (log) logs.push(log);
    }
  } else if (contact.phone) {
    const log = await logNotification({
      sosRequestId: sosRequest._id,
      emergencyId: sosRequest.emergencyId,
      recipientType: 'emergency_contact',
      recipientName: contact.name,
      recipientTarget: contact.phone,
      channel: 'sms',
      status: 'skipped_not_configured',
      message: bodyText,
      errorMessage: 'TWILIO SMS credentials not configured',
    });
    if (log) logs.push(log);
  }

  if (contact.phone && isTwilioWhatsAppConfigured()) {
    configuredAny = true;
    try {
      const sid = await sendTwilioMessage({ to: contact.phone, body: bodyText, isWhatsApp: true });
      anyDelivered = true;
      const log = await logNotification({
        sosRequestId: sosRequest._id,
        emergencyId: sosRequest.emergencyId,
        recipientType: 'emergency_contact',
        recipientName: contact.name,
        recipientTarget: contact.phone,
        channel: 'whatsapp',
        status: 'sent',
        message: bodyText,
        providerResponse: sid,
      });
      if (log) logs.push(log);
    } catch (err) {
      const log = await logNotification({
        sosRequestId: sosRequest._id,
        emergencyId: sosRequest.emergencyId,
        recipientType: 'emergency_contact',
        recipientName: contact.name,
        recipientTarget: contact.phone,
        channel: 'whatsapp',
        status: 'failed',
        message: bodyText,
        errorMessage: err.message,
      });
      if (log) logs.push(log);
    }
  }

  if (contact.email && isSmtpConfigured()) {
    configuredAny = true;
    try {
      const info = await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || 'MediFind Emergency'}" <${process.env.SMTP_FROM_EMAIL}>`,
        to: contact.email,
        subject: `Emergency Alert (${sosRequest.emergencyId}) - ${sosRequest.patientDetails?.name}`,
        text: bodyText,
      });
      anyDelivered = true;
      const log = await logNotification({
        sosRequestId: sosRequest._id,
        emergencyId: sosRequest.emergencyId,
        recipientType: 'emergency_contact',
        recipientName: contact.name,
        recipientTarget: contact.email,
        channel: 'email',
        status: 'sent',
        message: bodyText,
        providerResponse: info.messageId || 'sent',
      });
      if (log) logs.push(log);
    } catch (err) {
      const log = await logNotification({
        sosRequestId: sosRequest._id,
        emergencyId: sosRequest.emergencyId,
        recipientType: 'emergency_contact',
        recipientName: contact.name,
        recipientTarget: contact.email,
        channel: 'email',
        status: 'failed',
        message: bodyText,
        errorMessage: err.message,
      });
      if (log) logs.push(log);
    }
  }

  return {
    notified: anyDelivered,
    status: anyDelivered ? 'sent' : configuredAny ? 'failed' : 'provider_not_configured',
    logs,
  };
};

/**
 * Forward SOS request to an external ambulance dispatch provider API ONLY when configured.
 */
const forwardToExternalAmbulanceProvider = async (sosRequest) => {
  if (sosRequest.isTestMode) {
    const log = await logNotification({
      sosRequestId: sosRequest._id,
      emergencyId: sosRequest.emergencyId,
      recipientType: 'ambulance_provider',
      recipientName: process.env.AMBULANCE_PROVIDER_NAME || 'External Ambulance API',
      recipientTarget: process.env.AMBULANCE_PROVIDER_API_URL || 'not_configured',
      channel: 'webhook_api',
      status: 'test_mode_suppressed',
      message: 'Suppressed external dispatch in test mode.',
    });
    return { integrated: false, dispatched: false, status: 'test_mode_suppressed', log };
  }

  if (!isAmbulanceProviderConfigured()) {
    const log = await logNotification({
      sosRequestId: sosRequest._id,
      emergencyId: sosRequest.emergencyId,
      recipientType: 'ambulance_provider',
      recipientName: 'External Ambulance Provider',
      recipientTarget: 'unconfigured',
      channel: 'webhook_api',
      status: 'skipped_not_configured',
      message: 'No AMBULANCE_PROVIDER_API_URL configured; awaiting manual admin/108 coordination.',
    });
    return { integrated: false, dispatched: false, status: 'provider_not_configured', log };
  }

  try {
    const res = await fetch(process.env.AMBULANCE_PROVIDER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AMBULANCE_PROVIDER_API_KEY}`,
      },
      body: JSON.stringify({
        emergencyId: sosRequest.emergencyId,
        emergencyType: sosRequest.emergencyType,
        patientName: sosRequest.patientDetails?.name,
        callbackNumber: sosRequest.callbackNumber || sosRequest.patientDetails?.phone,
        coordinates: sosRequest.location?.coordinates,
        address: sosRequest.location?.address,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Provider returned HTTP ${res.status}`);
    }

    const log = await logNotification({
      sosRequestId: sosRequest._id,
      emergencyId: sosRequest.emergencyId,
      recipientType: 'ambulance_provider',
      recipientName: process.env.AMBULANCE_PROVIDER_NAME || 'External Ambulance API',
      recipientTarget: process.env.AMBULANCE_PROVIDER_API_URL,
      channel: 'webhook_api',
      status: 'delivered',
      message: 'Forwarded SOS dispatch request to external ambulance provider.',
      providerResponse: JSON.stringify(data).slice(0, 500),
    });

    return {
      integrated: true,
      dispatched: Boolean(data.dispatched || data.dispatchId || data.referenceId),
      externalReferenceId: data.referenceId || data.dispatchId || '',
      ambulance: data.ambulance || null,
      log,
    };
  } catch (err) {
    const log = await logNotification({
      sosRequestId: sosRequest._id,
      emergencyId: sosRequest.emergencyId,
      recipientType: 'ambulance_provider',
      recipientName: process.env.AMBULANCE_PROVIDER_NAME || 'External Ambulance API',
      recipientTarget: process.env.AMBULANCE_PROVIDER_API_URL,
      channel: 'webhook_api',
      status: 'failed',
      message: 'External ambulance API forwarding failed.',
      errorMessage: err.message,
    });
    return { integrated: true, dispatched: false, error: err.message, log };
  }
};

module.exports = {
  getIntegrationCapabilities,
  logNotification,
  notifyEmergencyContact,
  forwardToExternalAmbulanceProvider,
};
