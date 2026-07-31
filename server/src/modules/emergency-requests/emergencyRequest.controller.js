import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  createEmergencyRequest,
  listMyEmergencyRequests,
  getMyEmergencyRequestById,
  runMatchingForRequest,
  selectClinicForRequest,
  cancelEmergencyRequest,
  listEmergencyRequestsForClinic,
  getEmergencyRequestForClinic,
  acceptEmergencyRequest,
  rejectEmergencyRequest,
  markEnRoute,
  markArrived,
  completeEmergencyRequest,
} from './emergencyRequest.service.js';

export const create = asyncHandler(async (req, res) => {
  const request = await createEmergencyRequest(req.user.id, req.params.petId, req.sanitizedBody);
  new ApiResponse(201, { emergencyRequest: request }, 'Emergency request created').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const requests = await listMyEmergencyRequests(req.user.id);
  new ApiResponse(200, { emergencyRequests: requests }, 'Emergency requests retrieved').send(res);
});

export const getMine = asyncHandler(async (req, res) => {
  const request = await getMyEmergencyRequestById(req.user.id, req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request retrieved').send(res);
});

export const match = asyncHandler(async (req, res) => {
  const { request, matches, disclaimer } = await runMatchingForRequest(
    req.user.id,
    req.params.emergencyRequestId
  );

  new ApiResponse(
    200,
    {
      emergencyRequestId: request.emergencyRequestId,
      matchingVersion: request.matchingVersion,
      matches,
      disclaimer,
    },
    'Clinic matching completed'
  ).send(res);
});

export const selectClinic = asyncHandler(async (req, res) => {
  const request = await selectClinicForRequest(
    req.user.id,
    req.params.emergencyRequestId,
    req.body.clinicId
  );
  new ApiResponse(200, { emergencyRequest: request }, 'Clinic selected').send(res);
});

export const cancel = asyncHandler(async (req, res) => {
  const request = await cancelEmergencyRequest(
    req.user.id,
    req.params.emergencyRequestId,
    req.body.cancellationReason
  );
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request cancelled').send(res);
});

export const listForClinic = asyncHandler(async (req, res) => {
  const requests = await listEmergencyRequestsForClinic(req.clinic);
  new ApiResponse(200, { emergencyRequests: requests }, 'Emergency requests retrieved').send(res);
});

export const getForClinic = asyncHandler(async (req, res) => {
  const request = await getEmergencyRequestForClinic(req.clinic, req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request retrieved').send(res);
});

export const accept = asyncHandler(async (req, res) => {
  const request = await acceptEmergencyRequest(req.clinic, req.params.emergencyRequestId, req.user.id);
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request accepted').send(res);
});

export const reject = asyncHandler(async (req, res) => {
  const request = await rejectEmergencyRequest(req.clinic, req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request rejected').send(res);
});

export const enRoute = asyncHandler(async (req, res) => {
  const request = await markEnRoute(req.clinic, req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Marked as en route').send(res);
});

export const arrived = asyncHandler(async (req, res) => {
  const request = await markArrived(req.clinic, req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Marked as arrived').send(res);
});

export const complete = asyncHandler(async (req, res) => {
  const request = await completeEmergencyRequest(req.clinic, req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request completed').send(res);
});
