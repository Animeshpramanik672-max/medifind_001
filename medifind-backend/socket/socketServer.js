const { Server } = require('socket.io');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const SOSRequest = require('../models/SOSRequest');
const { verifyAuthToken, validateAccountSession } = require('../utils/authHelpers');
const { createSosRequestRecord, updateSosStatusRecord } = require('../services/sosCoreService');

let ioInstance = null;

const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  });
  return cookies;
};

const emitToAdmins = (event, payload) => {
  if (!ioInstance) return false;
  const adminRoom = ioInstance.sockets.adapter.rooms.get('admin:sos');
  ioInstance.to('admin:sos').emit(event, payload);
  return Boolean(adminRoom && adminRoom.size > 0);
};

const emitToPatient = (patientId, sosId, event, payload) => {
  if (!ioInstance) return false;
  if (patientId) {
    ioInstance.to(`user:${String(patientId)}`).emit(event, payload);
  }
  if (sosId) {
    ioInstance.to(`sos:${String(sosId)}`).emit(event, payload);
  }
  return true;
};

const getSocketStatus = () => {
  if (!ioInstance) {
    return { initialized: false, connectedClients: 0, activeAdminsOnline: 0 };
  }
  const adminRoom = ioInstance.sockets.adapter.rooms.get('admin:sos');
  return {
    initialized: true,
    connectedClients: ioInstance.engine?.clientsCount || 0,
    activeAdminsOnline: adminRoom ? adminRoom.size : 0,
  };
};

const socketEmitter = {
  emitToAdmins,
  emitToPatient,
};

const initSocketServer = (httpServer, corsOriginFn) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: corsOriginFn,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH'],
    },
    transports: ['websocket', 'polling'],
  });

  // Authenticate every socket handshake via JWT
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || '');
      const authHeader = socket.handshake.headers?.authorization || '';
      const headerToken = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
      const token =
        socket.handshake.auth?.token ||
        headerToken ||
        cookies.admin_token ||
        cookies.token;

      if (!token) {
        return next(new Error('Authentication required for real-time emergency socket.'));
      }

      const decoded = verifyAuthToken(token);
      if (!decoded || !decoded.id) {
        return next(new Error('Invalid authentication token.'));
      }

      let account = null;
      if (decoded.role === 'admin') {
        account = await Admin.findById(decoded.id).select('+lockUntil');
      } else if (decoded.role === 'hospital') {
        account = await Hospital.findById(decoded.id).select('+lockUntil');
      } else if (decoded.role === 'doctor') {
        account = await Doctor.findById(decoded.id).select('+lockUntil');
      } else {
        account = await User.findById(decoded.id).select('+lockUntil');
        if (!account) account = await Doctor.findById(decoded.id).select('+lockUntil');
        if (!account) account = await Admin.findById(decoded.id).select('+lockUntil');
      }

      const sessionCheck = validateAccountSession(decoded, account);
      if (!sessionCheck.valid) {
        return next(new Error(sessionCheck.message || 'Account unauthorized or revoked.'));
      }

      socket.user = account;
      socket.userRole = account.role;
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const uid = String(socket.user._id);
    const role = socket.userRole;

    if (role === 'admin') {
      socket.join('admin:sos');
    } else if (role === 'hospital') {
      socket.join(`hospital:${uid}`);
    } else {
      socket.join(`user:${uid}`);
    }

    socket.on('sos:join-room', async ({ sosId }, ack) => {
      try {
        if (!sosId) return ack?.({ success: false, message: 'sosId required' });
        const sos = await SOSRequest.findById(sosId).select('patientId emergencyId');
        if (!sos) return ack?.({ success: false, message: 'SOS request not found' });

        if (role !== 'admin' && String(sos.patientId) !== uid) {
          return ack?.({ success: false, message: 'Unauthorized room access' });
        }
        socket.join(`sos:${String(sos._id)}`);
        return ack?.({ success: true, room: `sos:${String(sos._id)}` });
      } catch (err) {
        return ack?.({ success: false, message: err.message });
      }
    });

    socket.on('sos:create', async (payload, ack) => {
      try {
        if (role !== 'user') {
          return ack?.({ success: false, message: 'Only patient accounts can trigger SOS.' });
        }
        const result = await createSosRequestRecord({
          user: socket.user,
          payload,
          socketEmitter,
        });
        socket.join(`sos:${String(result.sosRequest._id)}`);
        return ack?.({ success: true, ...result });
      } catch (err) {
        return ack?.({
          success: false,
          message: err.message || 'Failed to create SOS request',
          statusCode: err.statusCode || 500,
          existingRequest: err.existingRequest || null,
        });
      }
    });

    socket.on('sos:location-update', async ({ sosId, latitude, longitude, accuracy, address }, ack) => {
      try {
        if (role !== 'user') {
          return ack?.({ success: false, message: 'Only patient can update patient GPS.' });
        }
        const lat = Number(latitude);
        const lng = Number(longitude);
        if (Number.isNaN(lat) || Number.isNaN(lng)) {
          return ack?.({ success: false, message: 'Invalid coordinates' });
        }
        const sos = await SOSRequest.findById(sosId);
        if (!sos || String(sos.patientId) !== uid) {
          return ack?.({ success: false, message: 'Unauthorized or SOS request not found' });
        }
        if (['resolved', 'cancelled'].includes(sos.status)) {
          return ack?.({ success: false, message: 'SOS request is already closed.' });
        }

        sos.location.coordinates = [lng, lat];
        if (accuracy != null && !Number.isNaN(Number(accuracy))) {
          sos.location.accuracy = Math.round(Number(accuracy));
        }
        if (address) {
          sos.location.address = String(address).trim();
        }
        sos.location.googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
        await sos.save();

        emitToAdmins('sos:location-updated', {
          sosId: sos._id,
          emergencyId: sos.emergencyId,
          location: sos.location,
        });
        emitToPatient(sos.patientId, sos._id, 'sos:location-updated', {
          sosId: sos._id,
          emergencyId: sos.emergencyId,
          location: sos.location,
        });

        return ack?.({ success: true, location: sos.location });
      } catch (err) {
        return ack?.({ success: false, message: err.message });
      }
    });

    socket.on('sos:cancel', async ({ sosId, reason }, ack) => {
      try {
        const updated = await updateSosStatusRecord({
          sosId,
          nextStatus: 'cancelled',
          note: reason || 'Cancelled by patient via real-time socket',
          actorRole: role === 'admin' ? 'admin' : 'patient',
          actorId: socket.user._id,
          actorName: socket.user.name,
          socketEmitter,
        });
        return ack?.({ success: true, sosRequest: updated });
      } catch (err) {
        return ack?.({ success: false, message: err.message });
      }
    });
  });

  return ioInstance;
};

module.exports = {
  initSocketServer,
  emitToAdmins,
  emitToPatient,
  getSocketStatus,
  socketEmitter,
};
