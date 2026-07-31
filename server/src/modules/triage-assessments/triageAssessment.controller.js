import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  runPublicTriageAssessment,
  createOwnerTriageAssessment,
  listOwnerTriageAssessments,
  getTriageAssessmentForUser,
} from './triageAssessment.service.js';
import { createEmergencyRequestFromTriageAssessment } from '../emergency-requests/emergencyRequest.service.js';

export const publicAssess = asyncHandler(async (req, res) => {
  const result = await runPublicTriageAssessment(req.sanitizedBody);
  new ApiResponse(200, result, 'Triage assessment completed').send(res);
});

export const createForPet = asyncHandler(async (req, res) => {
  const assessment = await createOwnerTriageAssessment(req, req.user.id, req.params.petId, req.sanitizedBody);
  new ApiResponse(201, { assessment }, 'Triage assessment created').send(res);
});

export const listForPet = asyncHandler(async (req, res) => {
  const assessments = await listOwnerTriageAssessments(req.user.id, req.params.petId);
  new ApiResponse(200, { assessments }, 'Triage assessments retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const assessment = await getTriageAssessmentForUser(req.user, req.params.triageAssessmentId);
  new ApiResponse(200, { assessment }, 'Triage assessment retrieved').send(res);
});

export const createEmergencyRequestFromAssessment = asyncHandler(async (req, res) => {
  const assessment = await getTriageAssessmentForUser(req.user, req.params.triageAssessmentId);
  const emergencyRequest = await createEmergencyRequestFromTriageAssessment(
    req.user.id,
    assessment,
    req.sanitizedBody
  );
  new ApiResponse(201, { emergencyRequest }, 'Emergency request created from triage assessment').send(res);
});
