import crypto from 'crypto';

export type UserRole = 'FARMER' | 'BUYER' | 'DELIVERY_MANAGER' | 'ADMIN';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp?: number;
}

const getSecret = () => process.env.JWT_SECRET || 'kisankart-dev-secret-key';

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function signToken(payload: JwtPayload, expiresInSeconds = 7 * 24 * 3600): string {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
    })
  );
  const signature = base64url(
    crypto.createHmac('sha256', getSecret()).update(`${header}.${body}`).digest()
  );
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): JwtPayload {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token format');
  const [header, body, sig] = parts;
  const expected = base64url(
    crypto.createHmac('sha256', getSecret()).update(`${header}.${body}`).digest()
  );
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    throw new Error('Invalid token signature');
  }
  const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as JwtPayload;
  if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired');
  }
  return decoded;
}
