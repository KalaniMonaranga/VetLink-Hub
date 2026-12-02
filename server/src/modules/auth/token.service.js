import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { env } from '../../config/environment.js';

const JWT_ALGORITHM = 'HS256';

export const generateAccessToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpires,
    algorithm: JWT_ALGORITHM,
  });

export const generateRefreshToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), role: user.role, jti: crypto.randomUUID() },
    env.jwtRefreshSecret,
    {
      expiresIn: env.jwtRefreshExpires,
      algorithm: JWT_ALGORITHM,
    }
  );

export const verifyAccessToken = (token) =>
  jwt.verify(token, env.jwtAccessSecret, { algorithms: [JWT_ALGORITHM] });

export const verifyRefreshToken = (token) =>
  jwt.verify(token, env.jwtRefreshSecret, { algorithms: [JWT_ALGORITHM] });

// Refresh tokens are high-entropy JWTs, not human-chosen passwords, so a
// slow salted hash (bcrypt) is unnecessary here. bcrypt also silently
// truncates input at 72 bytes — since JWTs for the same user share a common
// header/payload prefix, this previously caused unrelated refresh tokens to
// collide under bcrypt.compare(). SHA-256 hashes the full token with no
// truncation and is the standard approach for storing opaque bearer tokens.
export const hashRefreshToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const compareRefreshToken = (token, hash) => {
  const candidateHash = crypto.createHash('sha256').update(token).digest('hex');
  const candidateBuffer = Buffer.from(candidateHash, 'hex');
  const storedBuffer = Buffer.from(hash, 'hex');

  if (candidateBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateBuffer, storedBuffer);
};

// Password reset tokens are high-entropy random values (not JWTs), sent to
// the user once by email and never displayed again. They are hashed with
// SHA-256 before storage for the same reason refresh tokens are — no
// bcrypt truncation risk, standard approach for opaque bearer tokens.
export const generatePasswordResetToken = () => crypto.randomBytes(32).toString('hex');

export const hashPasswordResetToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const comparePasswordResetToken = (token, hash) => {
  const candidateHash = crypto.createHash('sha256').update(token).digest('hex');
  const candidateBuffer = Buffer.from(candidateHash, 'hex');
  const storedBuffer = Buffer.from(hash, 'hex');

  if (candidateBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateBuffer, storedBuffer);
};
