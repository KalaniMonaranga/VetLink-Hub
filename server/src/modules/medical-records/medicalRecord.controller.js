import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createMedicalRecord,
  listMedicalRecordsForPet,
  getMedicalRecordById,
  updateMedicalRecord,
  softDeleteMedicalRecord,
  signMedicalRecord,
  createAmendment,
  listAmendmentsForRecord,
} from './medicalRecord.service.js';

export const create = asyncHandler(async (req, res) => {
  const record = await createMedicalRecord(
    req.user,
    req.veterinarian,
    req.params.petId,
    req.sanitizedBody
  );

  new ApiResponse(201, { record }, 'Medical record created').send(res);
});

export const listForPet = asyncHandler(async (req, res) => {
  const records = await listMedicalRecordsForPet(req.user, req.params.petId);

  new ApiResponse(200, { records }, 'Medical records retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const record = await getMedicalRecordById(req.user, req.params.recordId);

  new ApiResponse(200, { record }, 'Medical record retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const record = await updateMedicalRecord(req.user, req.params.recordId, req.sanitizedBody);

  new ApiResponse(200, { record }, 'Medical record updated').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  await softDeleteMedicalRecord(req.user, req.params.recordId);

  new ApiResponse(200, null, 'Medical record deleted').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const sign = asyncHandler(async (req, res) => {
  const record = await signMedicalRecord(req.user, req.params.recordId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'sign',
    entityType: 'medical_record',
    entityId: record.recordId,
    entityMongoId: record._id,
    description: `Signed medical record ${record.recordId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: { petId: record.petSnapshot?.petId, status: record.status },
  });

  new ApiResponse(200, { record }, 'Medical record signed').send(res);
});

export const createAmendmentHandler = asyncHandler(async (req, res) => {
  const amendment = await createAmendment(
    req.user,
    req.veterinarian,
    req.params.recordId,
    req.body
  );

  await writeAuditLog({
    actor: req.user.id,
    action: 'amend',
    entityType: 'medical_amendment',
    entityId: amendment.amendmentId,
    entityMongoId: amendment._id,
    description: `Created amendment for medical record ${amendment.originalRecordId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: { originalRecordId: amendment.originalRecordId },
  });

  new ApiResponse(201, { amendment }, 'Amendment created').send(res);
});

export const listAmendments = asyncHandler(async (req, res) => {
  const { record, amendments } = await listAmendmentsForRecord(req.user, req.params.recordId);

  new ApiResponse(200, { record, amendments }, 'Amendment history retrieved').send(res);
});
