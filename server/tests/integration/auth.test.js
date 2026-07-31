import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerUser, loginUser } from '../helpers/authTestHelper.js';
import { buildOwnerPayload } from '../helpers/factoryHelper.js';
import { updateOneRaw } from '../helpers/databaseTestHelper.js';

describe('Authentication', () => {
  it('registers a new owner and returns tokens without exposing the password', async () => {
    const { response } = await registerOwner();

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toBeTypeOf('string');
    expect(response.body.data.refreshToken).toBeTypeOf('string');
    expect(response.body.data.user.password).toBeUndefined();
    expect(response.body.data.user.refreshTokenHash).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    const payload = buildOwnerPayload();
    await registerUser(payload);

    const second = await registerUser(payload);

    expect(second.status).toBe(409);
    expect(second.body.success).toBe(false);
  });

  it('rejects public admin registration', async () => {
    const payload = buildOwnerPayload({ role: 'admin' });

    const res = await registerUser(payload);

    expect(res.status).toBe(400);
  });

  it('logs in with correct credentials', async () => {
    const { payload } = await registerOwner();

    const res = await loginUser(payload.email, payload.password);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTypeOf('string');
  });

  it('rejects login with incorrect password using a generic message', async () => {
    const { payload } = await registerOwner();

    const res = await loginUser(payload.email, 'WrongPassword123');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('rejects login for a nonexistent email with the same generic message', async () => {
    const res = await loginUser('does-not-exist@vetlinkhub.test', 'WhateverPass123');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('returns the current user on GET /me with a valid token', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/auth/me').set(authHeader(accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects GET /me without a token', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/auth/me');

    expect(res.status).toBe(401);
  });

  it('rejects a malformed JWT', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/auth/me').set(authHeader('not-a-real-jwt'));

    expect(res.status).toBe(401);
  });

  it('rejects a JWT with a tampered payload', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const parts = accessToken.split('.');
    const tamperedPayload = Buffer.from(JSON.stringify({ sub: '000000000000000000000000', role: 'admin' })).toString(
      'base64url'
    );
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    const res = await request.get('/api/v1/auth/me').set(authHeader(tamperedToken));

    expect(res.status).toBe(401);
  });

  it('rejects an access token issued for a since-deleted user', async () => {
    const { accessToken, user } = await registerOwner();
    const request = await getRequestAgent();

    const { User } = await import('../../src/modules/users/user.model.js');
    await User.findByIdAndDelete(user._id);

    const res = await request.get('/api/v1/auth/me').set(authHeader(accessToken));

    expect(res.status).toBe(401);
  });

  it('blocks a suspended user even with a still-valid access token', async () => {
    const { accessToken, user } = await registerOwner();
    const request = await getRequestAgent();

    await updateOneRaw('users', { _id: user._id }, { $set: { accountStatus: 'suspended' } });

    const res = await request.get('/api/v1/auth/me').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });

  it('rotates the refresh token and invalidates the previous one', async () => {
    const { payload } = await registerOwner();
    const loginRes = await loginUser(payload.email, payload.password);
    const request = await getRequestAgent();

    const oldRefreshToken = loginRes.body.data.refreshToken;

    const refreshRes = await request.post('/api/v1/auth/refresh').send({ refreshToken: oldRefreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.refreshToken).not.toBe(oldRefreshToken);

    const replay = await request.post('/api/v1/auth/refresh').send({ refreshToken: oldRefreshToken });
    expect(replay.status).toBe(401);
  });

  it('invalidates the refresh token after logout', async () => {
    const { payload } = await registerOwner();
    const loginRes = await loginUser(payload.email, payload.password);
    const request = await getRequestAgent();

    const accessToken = loginRes.body.data.accessToken;
    const refreshToken = loginRes.body.data.refreshToken;

    const logoutRes = await request.post('/api/v1/auth/logout').set(authHeader(accessToken));
    expect(logoutRes.status).toBe(200);

    const refreshAfterLogout = await request.post('/api/v1/auth/refresh').send({ refreshToken });
    expect(refreshAfterLogout.status).toBe(401);
  });

  it('every response includes an X-Request-ID header', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/health');

    expect(res.headers['x-request-id']).toBeTypeOf('string');
  });
});
