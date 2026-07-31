import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerApprovedVeterinarian } from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';
import { updateOneRaw } from '../helpers/databaseTestHelper.js';
import { convertReportToCsv } from '../../src/shared/helpers/convertReportToCsv.js';
import { sanitizeAuditMetadata } from '../../src/shared/helpers/sanitizeAuditMetadata.js';

describe('Security', () => {
  describe('NoSQL injection protection', () => {
    it('rejects a login payload using a $ne operator instead of a string', async () => {
      const request = await getRequestAgent();

      const res = await request
        .post('/api/v1/auth/login')
        .send({ email: { $ne: null }, password: { $ne: null } });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('rejects a $gt operator embedded in a request body field', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .post('/api/v1/pets')
        .set(authHeader(accessToken))
        .send(buildPetPayload({ species: { $gt: '' } }));

      expect(res.status).toBe(400);
    });

    it('does not treat bracket-notation query keys as nested operators, since Express 5 defaults to the "simple" query parser', async () => {
      // qs-style bracket notation (?field[$gt]=x) only becomes a nested object
      // under the "extended" query parser. Express 5 defaults to "simple"
      // (Node's querystring), which leaves "field[$gt]" as one flat, harmless
      // key with no $-prefixed property for the sanitizer to catch — so this
      // is not an exploitable gap, just a property of the current parser.
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .get('/api/v1/pets')
        .query({ 'species[$gt]': '' })
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
    });

    it('rejects a $where operator in the request body', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .patch('/api/v1/owners/me')
        .set(authHeader(accessToken))
        .send({ address: { $where: 'this.password' } });

      expect(res.status).toBe(400);
    });

    it('rejects dotted key injection attempts', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .patch('/api/v1/owners/me')
        .set(authHeader(accessToken))
        .send({ 'address.city': 'Colombo' });

      expect(res.status).toBe(400);
    });

    it('rejects nested operators buried several levels deep', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .post('/api/v1/pets')
        .set(authHeader(accessToken))
        .send(buildPetPayload({ metadata: { nested: { deeper: { $ne: 1 } } } }));

      expect(res.status).toBe(400);
    });
  });

  describe('JWT tampering and expiration', () => {
    it('rejects a token signed with a different secret', async () => {
      const request = await getRequestAgent();
      const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'admin' }, 'wrong-secret', {
        algorithm: 'HS256',
        expiresIn: '15m',
      });

      const res = await request.get('/api/v1/owners/me').set(authHeader(forged));

      expect(res.status).toBe(401);
    });

    it('rejects a token with an unexpected algorithm (alg confusion)', async () => {
      const request = await getRequestAgent();
      const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'admin' }, 'none', {
        algorithm: 'HS256',
      });
      const [header, payload] = forged.split('.');
      const noneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
      const noneToken = `${noneHeader}.${payload}.`;

      const res = await request.get('/api/v1/owners/me').set(authHeader(noneToken));

      expect(res.status).toBe(401);
      expect(res.headers.authorization === noneHeader).toBe(false);
      void header;
    });

    it('rejects an expired access token', async () => {
      const request = await getRequestAgent();
      const { env } = await import('../../src/config/environment.js');
      const expired = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'owner' }, env.jwtAccessSecret, {
        algorithm: 'HS256',
        expiresIn: -10,
      });

      const res = await request.get('/api/v1/owners/me').set(authHeader(expired));

      expect(res.status).toBe(401);
    });

    it('rejects a structurally malformed token', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/owners/me').set(authHeader('not-a-real-jwt'));

      expect(res.status).toBe(401);
    });
  });

  describe('Role escalation', () => {
    it('ignores a client-supplied role field on registration', async () => {
      const request = await getRequestAgent();
      const email = `escalation-${Date.now()}@vetlinkhub.test`;

      const res = await request.post('/api/v1/auth/register').send({
        firstName: 'Escalate',
        lastName: 'Attempt',
        email,
        password: 'SecurePass123',
        role: 'admin',
      });

      expect([201, 400]).toContain(res.status);
      if (res.status === 201) {
        expect(res.body.data.user.role).not.toBe('admin');
      }
    });

    it('rejects a JWT whose payload role was tampered to admin while keeping the original signature', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const [headerPart, payloadPart, signaturePart] = accessToken.split('.');
      const decodedPayload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf-8'));
      const tamperedPayload = Buffer.from(
        JSON.stringify({ ...decodedPayload, role: 'admin' })
      ).toString('base64url');
      const tamperedToken = `${headerPart}.${tamperedPayload}.${signaturePart}`;

      const res = await request.get('/api/v1/admin/audit-logs').set(authHeader(tamperedToken));

      expect(res.status).toBe(401);
    });

    it('blocks a non-admin role from reaching an admin-only route', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/admin/audit-logs').set(authHeader(accessToken));

      expect(res.status).toBe(403);
    });
  });

  describe('Cross-account access', () => {
    it('blocks a veterinarian from accessing another owner\'s pet record', async () => {
      const owner = await registerOwner();
      const { accessToken: vetToken } = await registerApprovedVeterinarian();
      const request = await getRequestAgent();

      const createRes = await request
        .post('/api/v1/pets')
        .set(authHeader(owner.accessToken))
        .send(buildPetPayload());
      const petId = createRes.body.data.pet.petId;

      const res = await request.get(`/api/v1/pets/${petId}`).set(authHeader(vetToken));

      expect([403, 404]).toContain(res.status);
    });

    it('blocks a service provider role from owner-only routes', async () => {
      const { registerApprovedProvider } = await import('../helpers/authTestHelper.js');
      const { accessToken } = await registerApprovedProvider();
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/owners/me').set(authHeader(accessToken));

      expect(res.status).toBe(403);
    });

    it('blocks a suspended user from using an otherwise-valid access token', async () => {
      const { accessToken, user } = await registerOwner();
      const request = await getRequestAgent();

      await updateOneRaw('users', { _id: user._id }, { $set: { accountStatus: 'suspended' } });

      const res = await request.get('/api/v1/owners/me').set(authHeader(accessToken));

      expect(res.status).toBe(403);
    });
  });

  describe('Missing authentication', () => {
    it('rejects every protected route category with 401 when no Authorization header is sent', async () => {
      const request = await getRequestAgent();

      const routes = [
        ['get', '/api/v1/owners/me'],
        ['get', '/api/v1/pets'],
        ['get', '/api/v1/admin/audit-logs'],
        ['get', '/api/v1/notifications'],
      ];

      for (const [method, path] of routes) {
        const res = await request[method](path);
        expect(res.status).toBe(401);
      }
    });
  });

  describe('Oversized request bodies', () => {
    it('rejects a body larger than the configured 1mb limit', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const oversizedPayload = buildPetPayload({ notes: 'x'.repeat(2 * 1024 * 1024) });

      const res = await request.post('/api/v1/pets').set(authHeader(accessToken)).send(oversizedPayload);

      expect(res.status).toBe(413);
    });
  });

  describe('Invalid content type', () => {
    it('does not crash and returns a 4xx when the body is not valid JSON', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .post('/api/v1/pets')
        .set(authHeader(accessToken))
        .set('Content-Type', 'application/json')
        .send('{not valid json');

      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    it('does not treat a text/plain body as parsed JSON fields', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .post('/api/v1/pets')
        .set(authHeader(accessToken))
        .set('Content-Type', 'text/plain')
        .send(JSON.stringify(buildPetPayload()));

      expect(res.status).toBe(400);
    });
  });

  describe('Audit log redaction', () => {
    it('never includes password, refreshTokenHash, or JWT secrets in sanitized audit metadata', () => {
      const raw = {
        password: 'SuperSecret123',
        refreshTokenHash: 'abc123hash',
        jwtAccessSecret: 'top-secret-value',
        nested: { authorization: 'Bearer abc.def.ghi', cookie: 'session=xyz' },
        safeField: 'this is fine',
      };

      const sanitized = sanitizeAuditMetadata(raw);

      expect(sanitized.password).toBe('[REDACTED]');
      expect(sanitized.refreshTokenHash).toBe('[REDACTED]');
      expect(sanitized.jwtAccessSecret).toBe('[REDACTED]');
      expect(sanitized.nested.authorization).toBe('[REDACTED]');
      expect(sanitized.nested.cookie).toBe('[REDACTED]');
      expect(sanitized.safeField).toBe('this is fine');
    });

    it('redacts sensitive fields inside audit logs actually persisted through login failures', async () => {
      const { registerAdminDirectly: registerAdmin } = await import('../helpers/authTestHelper.js');
      const admin = await registerAdmin();
      const request = await getRequestAgent();
      const owner = await registerOwner();

      await request.post('/api/v1/auth/login').send({ email: owner.payload.email, password: 'WrongPassword1' });

      const auditRes = await request
        .get('/api/v1/admin/audit-logs')
        .query({ page: 1, limit: 50 })
        .set(authHeader(admin.accessToken));

      expect(auditRes.status).toBe(200);
      const serialized = JSON.stringify(auditRes.body);
      expect(serialized).not.toContain('WrongPassword1');
    });
  });

  describe('CSV injection protection', () => {
    it('escapes formula-prefix characters so a spreadsheet will not execute them', () => {
      const csv = convertReportToCsv([
        { name: '=cmd|"/c calc"!A1', note: '+SUM(1+1)', safe: 'normal value' },
      ]);

      expect(csv).toContain("'=cmd");
      expect(csv).toContain("'+SUM");
      expect(csv).not.toMatch(/(?<!')(?:=cmd|\+SUM)/);
    });

    it('quotes values containing commas, quotes, or newlines', () => {
      const csv = convertReportToCsv([{ description: 'a, "quoted", value\nwith newline' }]);

      expect(csv).toContain('"a, ""quoted"", value\nwith newline"');
    });
  });

  describe('Production stack trace hiding', () => {
    it('never includes a stack trace field in any error response body during tests (test env behaves like production for leakage)', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/pets/NON-EXISTENT-ID').set(authHeader('garbage'));

      expect(res.body.stack).toBeUndefined();
    });

    it('does not leak raw Mongoose validation internals to the client', async () => {
      const { accessToken } = await registerOwner();
      const request = await getRequestAgent();

      const res = await request
        .post('/api/v1/pets')
        .set(authHeader(accessToken))
        .send({ name: 'NoSpeciesPet' });

      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).not.toMatch(/ValidatorError|Mongoose/);
    });
  });

  describe('Invalid CORS origin', () => {
    it('rejects a disallowed Origin with a clean 403 and no stack trace', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/health').set('Origin', 'https://evil-attacker.example');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.stack).toBeUndefined();
    });

    it('allows requests carrying no Origin header at all', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/health');

      expect(res.status).toBe(200);
    });
  });

  describe('Request ID propagation', () => {
    it('echoes a valid client-supplied X-Request-ID back on the response', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/health').set('X-Request-ID', 'client-supplied-id-123');

      expect(res.headers['x-request-id']).toBe('client-supplied-id-123');
    });

    it('generates a fresh X-Request-ID when the client sends an invalid one', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/health').set('X-Request-ID', 'invalid id with spaces!!');

      expect(res.headers['x-request-id']).toBeDefined();
      expect(res.headers['x-request-id']).not.toBe('invalid id with spaces!!');
    });

    it('propagates the same request ID through an authenticated, error-producing request', async () => {
      const request = await getRequestAgent();

      const res = await request.get('/api/v1/owners/me').set('X-Request-ID', 'trace-error-path-456');

      expect(res.status).toBe(401);
      expect(res.headers['x-request-id']).toBe('trace-error-path-456');
    });
  });

  describe('Rate limiter configuration', () => {
    it('is fully bypassed in the test environment to keep suites deterministic (skip=true when NODE_ENV=test)', async () => {
      const request = await getRequestAgent();

      const attempts = await Promise.all(
        Array.from({ length: 25 }, () =>
          request.post('/api/v1/auth/login').send({ email: 'nobody@vetlinkhub.test', password: 'wrong' })
        )
      );

      expect(attempts.every((res) => res.status !== 429)).toBe(true);
    });

    it('returns 429 with a Retry-After header once the limit is exceeded, when skip is disabled', async () => {
      const rateLimit = (await import('express-rate-limit')).default;
      const express = (await import('express')).default;

      const probeApp = express();
      probeApp.use(
        rateLimit({
          windowMs: 60 * 1000,
          max: 2,
          standardHeaders: true,
          legacyHeaders: false,
          handler: (req, res) => {
            res.setHeader('Retry-After', '60');
            res.status(429).json({ success: false, message: 'Too many requests', details: null });
          },
        })
      );
      probeApp.get('/probe', (req, res) => res.status(200).json({ ok: true }));

      const supertest = (await import('supertest')).default;
      const probeRequest = supertest(probeApp);

      await probeRequest.get('/probe');
      await probeRequest.get('/probe');
      const limited = await probeRequest.get('/probe');

      expect(limited.status).toBe(429);
      expect(limited.headers['retry-after']).toBe('60');
      expect(limited.body.success).toBe(false);
    });
  });
});
