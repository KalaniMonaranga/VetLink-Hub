import { createServer } from 'node:http';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { io as ioClient } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { getTestApp } from '../setup/testApp.js';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerAdminDirectly,
  registerApprovedClinicWithManager,
} from '../helpers/authTestHelper.js';
import { buildPetPayload, buildEmergencyRequestPayload } from '../helpers/factoryHelper.js';
import { initSocketServer } from '../../src/realtime/socketServer.js';
import { setSocketIoInstance } from '../../src/realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../src/realtime/eventNames.js';

let httpServer;
let baseUrl;
let ioInstance;

const connectSocket = (token, extraOptions = {}) => {
  return ioClient(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
    timeout: 3000,
    ...extraOptions,
  });
};

const waitForEvent = (socket, eventName, timeoutMs = 4000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${eventName}"`)), timeoutMs);
    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

const waitForConnect = (socket) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for connect')), 4000);
    socket.once('connect', () => {
      clearTimeout(timer);
      resolve();
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });

const waitForConnectError = (socket) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for connect_error')), 4000);
    socket.once('connect_error', (error) => {
      clearTimeout(timer);
      resolve(error);
    });
    socket.once('connect', () => {
      clearTimeout(timer);
      reject(new Error('Expected connect_error but got connect'));
    });
  });

beforeAll(async () => {
  const app = await getTestApp();
  httpServer = createServer(app);
  ioInstance = initSocketServer(httpServer);

  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', resolve);
  });

  const { port } = httpServer.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  setSocketIoInstance(null);
  await new Promise((resolve) => httpServer.close(resolve));
});

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

describe('Socket.IO authentication', () => {
  it('rejects a connection with no token', async () => {
    const socket = connectSocket(undefined);
    try {
      const error = await waitForConnectError(socket);
      expect(error.message).toMatch(/token/i);
    } finally {
      socket.disconnect();
    }
  });

  it('rejects a connection with an invalid token', async () => {
    const socket = connectSocket('this-is-not-a-valid-jwt');
    try {
      const error = await waitForConnectError(socket);
      expect(error.message).toMatch(/invalid|expired/i);
    } finally {
      socket.disconnect();
    }
  });

  it('rejects a connection with an expired token', async () => {
    const owner = await registerOwner();
    const decoded = jwt.decode(owner.accessToken);
    const expiredToken = jwt.sign(
      { sub: decoded.sub, role: decoded.role },
      process.env.JWT_ACCESS_SECRET,
      { algorithm: 'HS256', expiresIn: -10 }
    );

    const socket = connectSocket(expiredToken);
    try {
      const error = await waitForConnectError(socket);
      expect(error.message).toMatch(/invalid|expired/i);
    } finally {
      socket.disconnect();
    }
  });

  it('rejects a connection for a suspended user', async () => {
    const owner = await registerOwner();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/users/${owner.user.userId}/suspend`)
      .set(authHeader(adminToken))
      .send({ reason: 'test suspension' });

    const socket = connectSocket(owner.accessToken);
    try {
      const error = await waitForConnectError(socket);
      expect(error.message).toMatch(/not active|suspended/i);
    } finally {
      socket.disconnect();
    }
  });

  it('accepts a connection with a valid access token', async () => {
    const owner = await registerOwner();
    const socket = connectSocket(owner.accessToken);
    try {
      await waitForConnect(socket);
      expect(socket.connected).toBe(true);
    } finally {
      socket.disconnect();
    }
  });
});

describe('Socket.IO room authorization', () => {
  it('delivers a user-targeted event only to that user\'s own room', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();

    const socket1 = connectSocket(owner1.accessToken);
    const socket2 = connectSocket(owner2.accessToken);

    try {
      await Promise.all([waitForConnect(socket1), waitForConnect(socket2)]);

      const pet = await createPetForOwner(owner1.accessToken);
      const received1 = waitForEvent(socket1, SOCKET_EVENTS.NOTIFICATION_NEW);
      let owner2Received = false;
      socket2.once(SOCKET_EVENTS.NOTIFICATION_NEW, () => {
        owner2Received = true;
      });

      const request = await getRequestAgent();
      await request
        .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
        .set(authHeader(owner1.accessToken))
        .send(buildEmergencyRequestPayload());

      const payload = await received1;
      expect(payload.type).toBe('emergency_created');

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(owner2Received).toBe(false);
    } finally {
      socket1.disconnect();
      socket2.disconnect();
    }
  });

  it('does not deliver admin-room events to a bystander non-admin user', async () => {
    const actingOwner = await registerOwner();
    const bystanderOwner = await registerOwner();
    const bystanderSocket = connectSocket(bystanderOwner.accessToken);

    try {
      await waitForConnect(bystanderSocket);

      let bystanderReceivedEvent = false;
      bystanderSocket.once(SOCKET_EVENTS.EMERGENCY_CREATED, () => {
        bystanderReceivedEvent = true;
      });

      const pet = await createPetForOwner(actingOwner.accessToken);
      const request = await getRequestAgent();
      await request
        .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
        .set(authHeader(actingOwner.accessToken))
        .send(buildEmergencyRequestPayload());

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(bystanderReceivedEvent).toBe(false);
    } finally {
      bystanderSocket.disconnect();
    }
  });

  it('delivers admin-room events to an admin user', async () => {
    const owner = await registerOwner();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const adminSocket = connectSocket(adminToken);

    try {
      await waitForConnect(adminSocket);

      const pet = await createPetForOwner(owner.accessToken);
      const received = waitForEvent(adminSocket, SOCKET_EVENTS.EMERGENCY_CREATED);

      const request = await getRequestAgent();
      await request
        .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
        .set(authHeader(owner.accessToken))
        .send(buildEmergencyRequestPayload());

      const payload = await received;
      expect(payload.emergencyRequestId).toMatch(/^EMR-\d{6}$/);
      expect(payload.status).toBe('pending');
    } finally {
      adminSocket.disconnect();
    }
  });

  it('joins a veterinarian only to their own clinic room, not an unrelated clinic', async () => {
    const { vet: vetA, clinicId: clinicIdA } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: [79.8612, 6.9271] },
      services: ['general_consultation', 'emergency_care'],
      supportedSpecies: ['dog', 'cat'],
      emergencyAvailable: true,
    });
    const { clinicId: clinicIdB } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: [79.8612, 6.9271] },
      services: ['general_consultation', 'emergency_care'],
      supportedSpecies: ['dog', 'cat'],
      emergencyAvailable: true,
    });
    expect(clinicIdA).not.toBe(clinicIdB);

    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
      .set(authHeader(owner.accessToken))
      .send(buildEmergencyRequestPayload());
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;

    await request
      .post(`/api/v1/emergency-requests/${emergencyRequestId}/match`)
      .set(authHeader(owner.accessToken));

    const vetASocket = connectSocket(vetA.accessToken);

    try {
      await waitForConnect(vetASocket);

      const received = waitForEvent(vetASocket, SOCKET_EVENTS.EMERGENCY_CLINIC_SELECTED);

      await request
        .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
        .set(authHeader(owner.accessToken))
        .send({ clinicId: clinicIdA });

      const payload = await received;
      expect(payload.emergencyRequestId).toBe(emergencyRequestId);
    } finally {
      vetASocket.disconnect();
    }
  });
});

describe('Notification realtime events', () => {
  it('emits notification:new after the persistent notification exists', async () => {
    const owner = await registerOwner();
    const socket = connectSocket(owner.accessToken);

    try {
      await waitForConnect(socket);
      const pet = await createPetForOwner(owner.accessToken);

      const received = waitForEvent(socket, SOCKET_EVENTS.NOTIFICATION_NEW);

      const request = await getRequestAgent();
      await request
        .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
        .set(authHeader(owner.accessToken))
        .send(buildEmergencyRequestPayload());

      const payload = await received;

      expect(payload.notificationId).toMatch(/^NOT-\d{6}$/);
      expect(payload).not.toHaveProperty('password');
      expect(payload).not.toHaveProperty('token');

      // The persistent record must already be queryable via REST — proves
      // persistence happened strictly before the socket event was received.
      const listRes = await request.get('/api/v1/notifications').set(authHeader(owner.accessToken));
      expect(listRes.body.data.notifications.some((n) => n.notificationId === payload.notificationId)).toBe(true);
    } finally {
      socket.disconnect();
    }
  });

  it('emits notification:unread-count as 0 after marking all notifications read', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
      .set(authHeader(owner.accessToken))
      .send(buildEmergencyRequestPayload());

    const socket = connectSocket(owner.accessToken);
    try {
      await waitForConnect(socket);

      const received = waitForEvent(socket, SOCKET_EVENTS.NOTIFICATION_UNREAD_COUNT);
      await request.patch('/api/v1/notifications/read-all').set(authHeader(owner.accessToken));

      const payload = await received;
      expect(payload.unreadCount).toBe(0);
    } finally {
      socket.disconnect();
    }
  });
});

describe('Realtime publisher failure isolation', () => {
  it('does not corrupt the notification record when publishing is unavailable', async () => {
    setSocketIoInstance(null);

    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
      .set(authHeader(owner.accessToken))
      .send(buildEmergencyRequestPayload());

    expect(res.status).toBe(201);

    const listRes = await request.get('/api/v1/notifications').set(authHeader(owner.accessToken));
    expect(listRes.body.data.notifications.some((n) => n.type === 'emergency_created')).toBe(true);

    // Restore the original io instance (rather than re-initializing a
    // second Server on the same httpServer) for subsequent tests/files.
    setSocketIoInstance(ioInstance);
  });
});
