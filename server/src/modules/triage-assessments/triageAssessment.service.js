import { TriageAssessment } from './triageAssessment.model.js';
import { Pet } from '../pets/pet.model.js';
import { ApiError } from '../../core/ApiError.js';
import { runTriageAssessment } from '../triage-engine/triageEngine.service.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import { TRIAGE_ASSESSMENT_SOURCE } from '../../shared/constants/triageStatuses.js';

const MS_PER_MONTH = 30 * 24 * 60 * 60 * 1000;

const ageInMonths = (dateOfBirth) => {
  if (!dateOfBirth) return undefined;
  return Math.floor((Date.now() - new Date(dateOfBirth).getTime()) / MS_PER_MONTH);
};

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

const findAnyActivePet = async (petId) => {
  const pet = await Pet.findOne({ petId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

const buildPetSnapshot = (pet, input) => ({
  petId: pet.petId,
  species: pet.species,
  breed: pet.breed,
  ageMonths: ageInMonths(pet.dateOfBirth),
  weightKg: pet.weight?.unit === 'kg' ? pet.weight.value : undefined,
  pregnancyStatus: input.pregnancyStatus,
  chronicConditionCodes: pet.ownerReportedConditions || [],
});

const auditAssessment = async (req, assessment) => {
  await writeAuditLog({
    actor: req.user?.id,
    action: 'create',
    entityType: 'triage_assessment',
    entityId: assessment.triageAssessmentId,
    entityMongoId: assessment._id,
    description: `Triage assessment ${assessment.triageAssessmentId} completed with risk level ${assessment.riskLevel}`,
    requestContext: {
      requestId: req.requestId,
      method: req.method,
      route: req.originalUrl,
      ipAddress: req.ip,
      userAgent: req.headers?.['user-agent'],
    },
    result: 'success',
    // Only non-sensitive metadata — never the raw questionnaire text or
    // unrestricted symptom descriptions.
    metadata: {
      petId: assessment.pet ? String(assessment.pet) : undefined,
      riskLevel: assessment.riskLevel,
      rulesetVersion: assessment.rulesetVersion,
    },
  });
};

export const runPublicTriageAssessment = async (input) => {
  const engineResult = await runTriageAssessment(input);

  return {
    assessmentStatus: engineResult.assessmentStatus,
    riskLevel: engineResult.riskLevel,
    totalScore: engineResult.totalScore,
    matchedRules: engineResult.matchedRules,
    redFlags: engineResult.redFlags,
    reasons: engineResult.reasons,
    safeFirstAidGuidance: engineResult.safeFirstAidGuidance,
    recommendedAction: engineResult.recommendedAction,
    clinicSearchRecommended: engineResult.clinicSearchRecommended,
    emergencyRequestSuggested: engineResult.emergencyRequestSuggested,
    rulesetVersion: engineResult.rulesetVersion,
    disclaimer: engineResult.disclaimer,
  };
};

export const createOwnerTriageAssessment = async (req, ownerId, petId, input) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const engineResult = await runTriageAssessment(input);

  const assessment = await TriageAssessment.create({
    owner: ownerId,
    pet: pet._id,
    source: TRIAGE_ASSESSMENT_SOURCE.AUTHENTICATED_OWNER,
    inputSnapshot: engineResult.normalizedInput,
    petSnapshot: buildPetSnapshot(pet, engineResult.normalizedInput),
    assessmentStatus: engineResult.assessmentStatus,
    riskLevel: engineResult.riskLevel,
    totalScore: engineResult.totalScore,
    matchedRules: engineResult.matchedRules,
    redFlags: engineResult.redFlags,
    reasons: engineResult.reasons,
    safeFirstAidGuidance: engineResult.safeFirstAidGuidance,
    recommendedAction: engineResult.recommendedAction,
    clinicSearchRecommended: engineResult.clinicSearchRecommended,
    emergencyRequestSuggested: engineResult.emergencyRequestSuggested,
    rulesetVersion: engineResult.rulesetVersion,
    disclaimer: engineResult.disclaimer,
  });

  await auditAssessment(req, assessment);

  return assessment;
};

export const listOwnerTriageAssessments = async (ownerId, petId) => {
  const pet = await findOwnedActivePet(petId, ownerId);
  return TriageAssessment.find({ pet: pet._id, owner: ownerId }).sort({ assessedAt: -1 });
};

const findAssessmentOrThrow = async (triageAssessmentId) => {
  const assessment = await TriageAssessment.findOne({ triageAssessmentId });
  if (!assessment) {
    throw ApiError.notFound('Triage assessment not found');
  }
  return assessment;
};

export const getTriageAssessmentForUser = async (requestingUser, triageAssessmentId) => {
  const assessment = await findAssessmentOrThrow(triageAssessmentId);

  if (requestingUser.role === 'owner') {
    if (!assessment.owner || String(assessment.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Triage assessment not found');
    }
    return assessment;
  }

  if (requestingUser.role === 'admin') {
    return assessment;
  }

  if (requestingUser.role === 'veterinarian') {
    if (!assessment.pet) {
      throw ApiError.notFound('Triage assessment not found');
    }
    const grant = await findValidAccessGrant(assessment.pet, requestingUser.id);
    if (!grant) {
      throw ApiError.forbidden('You do not have an active access grant for this pet');
    }
    return assessment;
  }

  throw ApiError.forbidden('You do not have permission to view this triage assessment');
};

export { findAnyActivePet, findOwnedActivePet, ageInMonths };
