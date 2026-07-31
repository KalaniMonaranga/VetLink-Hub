import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createPrescription,
  recheckConflicts,
  listPrescriptionsForPet,
  getPrescriptionById,
  updatePrescription,
  signPrescription,
  cancelPrescription,
  softDeletePrescription,
} from './prescription.service.js';

export const create = asyncHandler(async (req, res) => {
  const { prescription, alerts } = await createPrescription(
    req.user,
    req.veterinarian,
    req.params.petId,
    req.sanitizedBody
  );

  new ApiResponse(201, { prescription, alerts }, 'Prescription created').send(res);
});

export const listForPet = asyncHandler(async (req, res) => {
  const prescriptions = await listPrescriptionsForPet(req.user, req.params.petId);
  new ApiResponse(200, { prescriptions }, 'Prescriptions retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const prescription = await getPrescriptionById(req.user, req.params.prescriptionId);
  new ApiResponse(200, { prescription }, 'Prescription retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const prescription = await updatePrescription(
    req.user,
    req.params.prescriptionId,
    req.sanitizedBody
  );
  new ApiResponse(200, { prescription }, 'Prescription updated').send(res);
});

export const recheck = asyncHandler(async (req, res) => {
  const { prescription, alerts } = await recheckConflicts(req.user, req.params.prescriptionId);
  new ApiResponse(200, { prescription, alerts }, 'Conflict check re-run').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const sign = asyncHandler(async (req, res) => {
  const prescription = await signPrescription(req.user, req.params.prescriptionId, req.body);

  await writeAuditLog({
    actor: req.user.id,
    action: 'sign',
    entityType: 'prescription',
    entityId: prescription.prescriptionId,
    entityMongoId: prescription._id,
    description: `Signed prescription ${prescription.prescriptionId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: {
      petId: prescription.petSnapshot?.petId,
      status: prescription.status,
      hasCriticalConflict: prescription.conflictCheck?.hasCriticalConflict,
    },
  });

  if (prescription.conflictCheck?.hasCriticalConflict) {
    await writeAuditLog({
      actor: req.user.id,
      action: 'verify',
      entityType: 'conflict_alert',
      entityId: prescription.prescriptionId,
      description: `Critical conflict acknowledged while signing prescription ${prescription.prescriptionId}`,
      requestContext: buildRequestContext(req),
      result: 'success',
      metadata: { prescriptionId: prescription.prescriptionId },
    });
  }

  new ApiResponse(200, { prescription }, 'Prescription signed').send(res);
});

export const cancel = asyncHandler(async (req, res) => {
  const prescription = await cancelPrescription(
    req.user,
    req.params.prescriptionId,
    req.body.cancellationReason
  );

  await writeAuditLog({
    actor: req.user.id,
    action: 'cancel',
    entityType: 'prescription',
    entityId: prescription.prescriptionId,
    entityMongoId: prescription._id,
    description: `Cancelled prescription ${prescription.prescriptionId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: { petId: prescription.petSnapshot?.petId },
  });

  new ApiResponse(200, { prescription }, 'Prescription cancelled').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  await softDeletePrescription(req.user, req.params.prescriptionId);
  new ApiResponse(200, null, 'Prescription deleted').send(res);
});
