import crypto from 'node:crypto';

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{1,100}$/;

export const requestIdMiddleware = (req, res, next) => {
  const incoming = req.headers['x-request-id'];

  const requestId =
    typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming)
      ? incoming
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  next();
};
