import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerApprovedClinicWithManager,
  registerApprovedVeterinarian,
  registerOwner,
} from '../helpers/authTestHelper.js';

describe('Clinic Staff - List', () => {
  it('lets a clinic staff member list clinic staff', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.staff).toHaveLength(1);
    expect(res.body.data.staff[0].staffRole).toBe('manager');
  });

  it('returns 403 when a non-staff veterinarian attempts to list staff', async () => {
    const { clinicId } = await registerApprovedClinicWithManager();
    const otherVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(otherVet.accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 403 when an owner attempts to list staff', async () => {
    const { clinicId } = await registerApprovedClinicWithManager();
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Clinic Staff - Invite', () => {
  it('lets a manager invite an approved veterinarian as staff', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const newVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: newVet.veterinarianId, staffRole: 'veterinarian' });

    expect(res.status).toBe(201);
    expect(res.body.data.staff.clinicStaffId).toMatch(/^CST-\d{6}$/);
    expect(res.body.data.staff.status).toBe('active');
  });

  it('rejects invite with an invalid veterinarianId format', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: 'not-valid', staffRole: 'veterinarian' });

    expect(res.status).toBe(400);
  });

  it('rejects invite with an invalid staffRole', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const newVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: newVet.veterinarianId, staffRole: 'owner' });

    expect(res.status).toBe(400);
  });

  it('rejects duplicate active invitation for the same veterinarian', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const newVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: newVet.veterinarianId, staffRole: 'veterinarian' });

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: newVet.veterinarianId, staffRole: 'veterinarian' });

    expect(res.status).toBe(409);
  });

  it('returns 403 when a non-manager staff member attempts to invite', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const staffVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: staffVet.veterinarianId, staffRole: 'veterinarian' });

    const anotherVet = await registerApprovedVeterinarian();
    const res = await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(staffVet.accessToken))
      .send({ veterinarianId: anotherVet.veterinarianId, staffRole: 'veterinarian' });

    expect(res.status).toBe(403);
  });
});

describe('Clinic Staff - Activate/Deactivate/Remove', () => {
  const inviteStaffVet = async (manager, clinicId) => {
    const request = await getRequestAgent();
    const staffVet = await registerApprovedVeterinarian();
    const res = await request
      .post(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken))
      .send({ veterinarianId: staffVet.veterinarianId, staffRole: 'veterinarian' });
    return { staffVet, clinicStaffId: res.body.data.staff.clinicStaffId };
  };

  it('deactivates a staff member', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const { clinicStaffId } = await inviteStaffVet(manager, clinicId);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/staff/${clinicStaffId}/deactivate`)
      .set(authHeader(manager.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.staff.status).toBe('inactive');
  });

  it('reactivates a deactivated staff member', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const { clinicStaffId } = await inviteStaffVet(manager, clinicId);
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/clinics/${clinicId}/staff/${clinicStaffId}/deactivate`)
      .set(authHeader(manager.accessToken));

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/staff/${clinicStaffId}/activate`)
      .set(authHeader(manager.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.staff.status).toBe('active');
  });

  it('removes a staff member', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const { clinicStaffId } = await inviteStaffVet(manager, clinicId);
    const request = await getRequestAgent();

    const res = await request
      .delete(`/api/v1/clinics/${clinicId}/staff/${clinicStaffId}`)
      .set(authHeader(manager.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.staff.status).toBe('removed');
  });

  it('prevents deactivating the last active manager', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const listRes = await request
      .get(`/api/v1/clinics/${clinicId}/staff`)
      .set(authHeader(manager.accessToken));
    const managerStaffId = listRes.body.data.staff[0].clinicStaffId;

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/staff/${managerStaffId}/deactivate`)
      .set(authHeader(manager.accessToken));

    expect(res.status).toBe(400);
  });

  it('returns 404 for a nonexistent clinicStaffId', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/staff/CST-999999/deactivate`)
      .set(authHeader(manager.accessToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-manager attempts to remove staff', async () => {
    const { vet: manager, clinicId } = await registerApprovedClinicWithManager();
    const { staffVet, clinicStaffId } = await inviteStaffVet(manager, clinicId);
    const request = await getRequestAgent();

    const res = await request
      .delete(`/api/v1/clinics/${clinicId}/staff/${clinicStaffId}`)
      .set(authHeader(staffVet.accessToken));

    expect(res.status).toBe(403);
  });
});
