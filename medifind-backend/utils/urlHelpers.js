/**
 * Dynamic URL resolution helpers for Local Development and Render Production
 */

const normalizeBaseUrl = (url = '') => String(url).trim().replace(/\/+$/, '');

/**
 * Resolve public backend base URL from env or incoming Express request headers
 */
const getBackendBaseUrl = (req) => {
  const configured =
    process.env.BACKEND_URL ||
    process.env.RENDER_EXTERNAL_URL;

  if (configured) {
    return normalizeBaseUrl(configured);
  }

  if (req && typeof req.get === 'function') {
    const forwardedProto = req.headers?.['x-forwarded-proto'];
    const protocol = forwardedProto ? String(forwardedProto).split(',')[0].trim() : req.protocol || 'http';
    const host = req.get('host');
    if (host) {
      return `${protocol}://${host}`;
    }
  }

  return `http://localhost:${process.env.PORT || 4000}`;
};

/**
 * Resolve primary frontend base URL (for links inside transactional emails)
 */
const getClientBaseUrl = () => {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  const firstOrigin = String(raw).split(',')[0];
  return normalizeBaseUrl(firstOrigin) || 'http://localhost:5173';
};

module.exports = {
  normalizeBaseUrl,
  getBackendBaseUrl,
  getClientBaseUrl,
};
