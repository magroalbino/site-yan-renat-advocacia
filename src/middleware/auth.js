const {
  createHmac,
  createHash,
  timingSafeEqual
} = require('crypto');

const COOKIE_NAME = 'yr_session';
const SESSION_DURATION_SECONDS = 8 * 60 * 60;

function isSessionConfigured() {
  return Boolean(
    process.env.SESSION_SECRET
    && Buffer.byteLength(process.env.SESSION_SECRET, 'utf8') >= 32
  );
}

function isAdminConfigured() {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  return Boolean(email && password && password.length >= 8 && password.length <= 128);
}

function secureCompare(value, expected) {
  const valueHash = createHash('sha256').update(value).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(valueHash, expectedHash);
}

function getCookie(req, name) {
  const cookies = (req.get('cookie') || '').split(';');
  for (const cookie of cookies) {
    const separator = cookie.indexOf('=');
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === name) {
      return cookie.slice(separator + 1).trim();
    }
  }
  return '';
}

function createSessionToken(account) {
  const payload = Buffer.from(JSON.stringify({
    ...account,
    expiresAt: Date.now() + SESSION_DURATION_SECONDS * 1000
  })).toString('base64url');
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function getSession(req) {
  if (!isSessionConfigured()) return null;
  const token = getCookie(req, COOKIE_NAME);
  if (!token || token.length > 2048) return null;

  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;

  const expectedSignature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!secureCompare(signature, expectedSignature)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) return null;
    if (typeof session.email !== 'string' || typeof session.name !== 'string') return null;

    if (session.role === 'admin') {
      if (typeof session.userId === 'string'
        && /^[a-f\d]{24}$/i.test(session.userId)) {
        return {
          role: 'admin',
          userId: session.userId,
          email: session.email,
          name: session.name
        };
      }
      if (!isAdminConfigured()
        || session.email !== process.env.ADMIN_EMAIL.trim().toLowerCase()) return null;
      return { role: 'admin', email: session.email, name: session.name };
    }

    if (session.role === 'user'
      && typeof session.userId === 'string'
      && /^[a-f\d]{24}$/i.test(session.userId)) {
      return {
        role: 'user',
        userId: session.userId,
        email: session.email,
        name: session.name
      };
    }
    return null;
  } catch (error) {
    return null;
  }
}

function issueSession(res, account) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production';
  const secureAttribute = secure ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${createSessionToken(account)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION_SECONDS}${secureAttribute}`
  );
}

function clearSession(res) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production';
  const secureAttribute = secure ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureAttribute}`
  );
}

function isAdmin(req) {
  return getSession(req)?.role === 'admin';
}

function requireSameOrigin(req, res, next) {
  const origin = req.get('origin');
  const expectedOrigin = `${req.protocol}://${req.get('host')}`;
  if (origin && origin !== expectedOrigin) {
    return res.status(403).json({ error: 'Origem não autorizada.' });
  }
  next();
}

module.exports = {
  clearSession,
  getSession,
  isAdmin,
  isAdminConfigured,
  isSessionConfigured,
  issueSession,
  requireSameOrigin,
  secureCompare
};
