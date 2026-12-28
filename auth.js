const crypto = require('crypto');
const b64 = (x) => Buffer.from(x).toString('base64url');
function hashPassword(pw) { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(pw, s, 64).toString('hex'); }
function verifyPassword(pw, stored) { const [s, h] = String(stored || '').split(':'); if (!s || !h) return false; return crypto.timingSafeEqual(crypto.scryptSync(pw, s, 64), Buffer.from(h, 'hex')); }
function signToken(payload, secret, ttl = 604800) { const head = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' })); const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttl })); return head + '.' + body + '.' + crypto.createHmac('sha256', secret).update(head + '.' + body).digest('base64url'); }
function verifyToken(token, secret) { try { const [head, body, sig] = String(token || '').split('.'); const exp = crypto.createHmac('sha256', secret).update(head + '.' + body).digest('base64url'); if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return null; const d = JSON.parse(Buffer.from(body, 'base64url').toString()); return d.exp > Date.now() / 1000 ? d : null; } catch { return null; } }
module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
