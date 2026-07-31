import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createClinic,
  listMyClinics,
  getClinicForManagement,
  updateClinic,
  submitClinic,
  listPendingClinics,
  getClinicByIdForAdmin,
  approveClinic,
  rejectClinic,
  suspendClinic,
  reactivateClinic,
  searchNearbyClinics,
  getPublicClinicById,
} from './clinic.service.js';

export const create = asyncHandler(async (req, res) => {
  const clinic = await createClinic(req.user, req.veterinarian, req.sanitizedBody);
  new ApiResponse(201, { clinic }, 'Clinic created').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const clinics = await listMyClinics(req.user.id);
  new ApiResponse(200, { clinics }, 'Your clinics retrieved').send(res);
});

export const manage = asyncHandler(async (req, res) => {
  const clinic = await getClinicForManagement(req.params.clinicId);
  new ApiResponse(200, { clinic }, 'Clinic retrieved for management').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const clinic = await updateClinic(req.params.clinicId, req.sanitizedBody);
  new ApiResponse(200, { clinic }, 'Clinic updated').send(res);
});

export const submit = asyncHandler(async (req, res) => {
  const clinic = await submitClinic(req.params.clinicId);
  new ApiResponse(200, { clinic }, 'Clinic submitted for review').send(res);
});

export const pending = asyncHandler(async (req, res) => {
  const clinics = await listPendingClinics();
  new ApiResponse(200, { clinics }, 'Pending clinics retrieved').send(res);
});

export const getByIdAdmin = asyncHandler(async (req, res) => {
  const clinic = await getClinicByIdForAdmin(req.params.clinicId);
  new ApiResponse(200, { clinic }, 'Clinic retrieved').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const approve = asyncHandler(async (req, res) => {
  const clinic = await approveClinic(req.params.clinicId, req.user.id);

  await writeAuditLog({
    actor: req.user.id,
    action: 'approve',
    entityType: 'clinic',
    entityId: clinic.clinicId,
    entityMongoId: clinic._id,
    description: `Approved clinic ${clinic.clinicId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { clinic }, 'Clinic approved').send(res);
});

export const reject = asyncHandler(async (req, res) => {
  const clinic = await rejectClinic(req.params.clinicId, req.user.id, req.body.rejectionReason);

  await writeAuditLog({
    actor: req.user.id,
    action: 'reject',
    entityType: 'clinic',
    entityId: clinic.clinicId,
    entityMongoId: clinic._id,
    description: `Rejected clinic ${clinic.clinicId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { clinic }, 'Clinic rejected').send(res);
});

export const suspend = asyncHandler(async (req, res) => {
  const clinic = await suspendClinic(req.params.clinicId, req.user.id);

  await writeAuditLog({
    actor: req.user.id,
    action: 'suspend',
    entityType: 'clinic',
    entityId: clinic.clinicId,
    entityMongoId: clinic._id,
    description: `Suspended clinic ${clinic.clinicId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { clinic }, 'Clinic suspended').send(res);
});

export const reactivate = asyncHandler(async (req, res) => {
  const clinic = await reactivateClinic(req.params.clinicId, req.user.id);

  await writeAuditLog({
    actor: req.user.id,
    action: 'reactivate',
    entityType: 'clinic',
    entityId: clinic.clinicId,
    entityMongoId: clinic._id,
    description: `Reactivated clinic ${clinic.clinicId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { clinic }, 'Clinic reactivated').send(res);
});

export const nearby = asyncHandler(async (req, res) => {
  const clinics = await searchNearbyClinics(req.query);
  new ApiResponse(200, { clinics }, 'Nearby clinics retrieved').send(res);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const clinic = await getPublicClinicById(req.params.clinicId);
  new ApiResponse(200, { clinic }, 'Clinic retrieved').send(res);
});
