import { listActiveEffectiveTriageRules } from '../triage-rules/triageRule.service.js';
import { TRIAGE_RISK_LEVEL, TRIAGE_RISK_RANK } from '../../shared/constants/triageRiskLevels.js';
import { TRIAGE_ASSESSMENT_STATUS } from '../../shared/constants/triageStatuses.js';

export const TRIAGE_ENGINE_VERSION = 'triage-engine-v1';

export const TRIAGE_DISCLAIMER =
  'This is a rule-based urgency assessment and not a veterinary diagnosis. Contact a qualified veterinarian when you are concerned about your pet.';

const INSUFFICIENT_INFORMATION_MESSAGE =
  'Some important information about your pet is unknown. Please contact a qualified veterinarian for professional assistance, even though this assessment could not be completed with full confidence.';

// Any of these questionnaire answers being "unknown" means the engine
// cannot safely rule out a red-flag condition. This list is intentionally
// conservative: when in doubt, ask a vet rather than reassure the owner.
const CRITICAL_ANSWER_KEYS = ['consciousnessStatus', 'breathingStatus', 'bleedingStatus'];

// A moderate-risk match is worth this many "moderate points" toward the
// escalation threshold below. Chosen so that a single moderate finding
// does not escalate risk, but a cluster of independent moderate findings
// (which together suggest a more serious picture than any one alone) does.
const MODERATE_ESCALATION_THRESHOLD = 3;

const normalize = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value);

const valuesMatch = (answerValue, ruleValue) => {
  if (Array.isArray(ruleValue)) {
    return ruleValue.map(normalize).includes(normalize(answerValue));
  }
  return normalize(answerValue) === normalize(ruleValue);
};

/**
 * Normalizes and defensively shapes raw questionnaire input into a plain,
 * predictable object. Never executes or interprets input as code — every
 * field is read as a plain value and either kept, dropped, or coerced to a
 * primitive/array of primitives.
 */
export const normalizeTriageInput = (rawInput = {}) => {
  const input = rawInput && typeof rawInput === 'object' ? rawInput : {};

  const toStringArray = (value) =>
    Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];

  return {
    species: typeof input.species === 'string' ? input.species : undefined,
    breed: typeof input.breed === 'string' ? input.breed.trim().slice(0, 100) : undefined,
    ageMonths: typeof input.ageMonths === 'number' && Number.isFinite(input.ageMonths) ? input.ageMonths : undefined,
    weightKg: typeof input.weightKg === 'number' && Number.isFinite(input.weightKg) ? input.weightKg : undefined,
    symptomCodes: toStringArray(input.symptomCodes),
    symptomDuration: typeof input.symptomDuration === 'string' ? input.symptomDuration : undefined,
    symptomFrequency: typeof input.symptomFrequency === 'string' ? input.symptomFrequency : undefined,
    consciousnessStatus: typeof input.consciousnessStatus === 'string' ? input.consciousnessStatus : 'unknown',
    breathingStatus: typeof input.breathingStatus === 'string' ? input.breathingStatus : 'unknown',
    bleedingStatus: typeof input.bleedingStatus === 'string' ? input.bleedingStatus : 'unknown',
    trauma: typeof input.trauma === 'string' ? input.trauma : 'unknown',
    possibleIngestion: typeof input.possibleIngestion === 'string' ? input.possibleIngestion : 'unknown',
    mobilityStatus: typeof input.mobilityStatus === 'string' ? input.mobilityStatus : 'unknown',
    repeatedVomitingOrDiarrhoea:
      typeof input.repeatedVomitingOrDiarrhoea === 'string' ? input.repeatedVomitingOrDiarrhoea : 'unknown',
    seizure: typeof input.seizure === 'string' ? input.seizure : 'unknown',
    painBehaviour: typeof input.painBehaviour === 'string' ? input.painBehaviour : 'unknown',
    pregnancyStatus: typeof input.pregnancyStatus === 'string' ? input.pregnancyStatus : 'unknown',
    chronicConditionCodes: toStringArray(input.chronicConditionCodes),
    // Supplementary context only. Trimmed and length-capped. Never parsed,
    // executed, or used on its own to determine severity.
    additionalDescription:
      typeof input.additionalDescription === 'string' ? input.additionalDescription.trim().slice(0, 500) : undefined,
  };
};

const ruleAppliesToSpecies = (rule, input) => {
  if (!rule.species || rule.species.length === 0) return true;
  if (!input.species) return true;
  return rule.species.map(normalize).includes(normalize(input.species));
};

const ruleAppliesToAge = (rule, input) => {
  if (input.ageMonths === undefined) return true;
  if (rule.minimumAgeMonths !== undefined && input.ageMonths < rule.minimumAgeMonths) return false;
  if (rule.maximumAgeMonths !== undefined && input.ageMonths > rule.maximumAgeMonths) return false;
  return true;
};

// pregnancyApplicable=true means the rule is specifically about pregnancy
// risk; such rules only fire when the owner reported "yes". Rules that are
// not pregnancy-specific are unaffected by this check.
const ruleRequiresPregnancy = (rule, input) => {
  if (!rule.pregnancyApplicable) return true;
  return normalize(input.pregnancyStatus) === 'yes';
};

const ruleAppliesToChronicConditions = (rule, input) => {
  if (!rule.chronicConditionCodes || rule.chronicConditionCodes.length === 0) return true;
  const ownerCodes = (input.chronicConditionCodes || []).map(normalize);
  return rule.chronicConditionCodes.some((code) => ownerCodes.includes(normalize(code)));
};

const ruleSymptomCodesMatch = (rule, input) => {
  if (!rule.symptomCodes || rule.symptomCodes.length === 0) return true;
  const ownerCodes = (input.symptomCodes || []).map(normalize);
  return rule.symptomCodes.some((code) => ownerCodes.includes(normalize(code)));
};

const ruleRequiredAnswersMatch = (rule, input) => {
  const required = rule.requiredAnswers || {};
  return Object.entries(required).every(([key, expected]) => valuesMatch(input[key], expected));
};

const ruleExcludedAnswersMatch = (rule, input) => {
  const excluded = rule.excludedAnswers || {};
  return Object.entries(excluded).every(([key, excludedValue]) => !valuesMatch(input[key], excludedValue));
};

const ruleMatches = (rule, input) => {
  return (
    ruleAppliesToSpecies(rule, input) &&
    ruleAppliesToAge(rule, input) &&
    ruleRequiresPregnancy(rule, input) &&
    ruleAppliesToChronicConditions(rule, input) &&
    ruleSymptomCodesMatch(rule, input) &&
    ruleRequiredAnswersMatch(rule, input) &&
    ruleExcludedAnswersMatch(rule, input)
  );
};

const buildMatchedReason = (rule) => rule.urgencyMessage || rule.title;

const hasMissingCriticalAnswers = (input) =>
  CRITICAL_ANSWER_KEYS.some((key) => normalize(input[key]) === 'unknown' || input[key] === undefined);

/**
 * Deterministic, explainable, rule-based triage evaluation. Never uses
 * eval/Function/dynamic code — every rule is plain stored data matched with
 * ordinary equality/array-includes checks. Processing order matches the
 * required spec: species -> age -> pregnancy/chronic-condition ->
 * symptom/questionnaire conditions, then aggregate.
 */
export const runTriageAssessment = async (rawInput) => {
  const input = normalizeTriageInput(rawInput);

  const activeRules = await listActiveEffectiveTriageRules();
  const matchedRuleDocs = activeRules.filter((rule) => ruleMatches(rule, input));

  const matchedRules = matchedRuleDocs.map((rule) => ({
    ruleId: rule.ruleId,
    version: rule.version,
    title: rule.title,
    matchedReason: buildMatchedReason(rule),
    riskLevel: rule.riskLevel,
    score: rule.score,
    isRedFlag: rule.isRedFlag,
  }));

  const redFlags = matchedRules.filter((m) => m.isRedFlag);

  const totalScore = matchedRules.reduce((sum, m) => sum + (m.score || 0), 0);

  const hasCriticalRedFlag = redFlags.some((r) => r.riskLevel === TRIAGE_RISK_LEVEL.CRITICAL);
  const hasHighRedFlag = redFlags.some((r) => r.riskLevel === TRIAGE_RISK_LEVEL.HIGH);
  const moderateMatchCount = matchedRules.filter((m) => m.riskLevel === TRIAGE_RISK_LEVEL.MODERATE).length;

  let riskLevel = TRIAGE_RISK_LEVEL.LOW;

  const highestMatchedRank = matchedRules.reduce(
    (highest, m) => Math.max(highest, TRIAGE_RISK_RANK[m.riskLevel] || 0),
    0
  );
  if (highestMatchedRank > 0) {
    riskLevel = Object.keys(TRIAGE_RISK_RANK).find((level) => TRIAGE_RISK_RANK[level] === highestMatchedRank);
  }

  if (hasCriticalRedFlag) {
    riskLevel = TRIAGE_RISK_LEVEL.CRITICAL;
  } else if (hasHighRedFlag && TRIAGE_RISK_RANK[riskLevel] < TRIAGE_RISK_RANK[TRIAGE_RISK_LEVEL.HIGH]) {
    riskLevel = TRIAGE_RISK_LEVEL.HIGH;
  } else if (
    moderateMatchCount >= MODERATE_ESCALATION_THRESHOLD &&
    TRIAGE_RISK_RANK[riskLevel] < TRIAGE_RISK_RANK[TRIAGE_RISK_LEVEL.HIGH]
  ) {
    riskLevel = TRIAGE_RISK_LEVEL.HIGH;
  }

  const missingCriticalAnswers = hasMissingCriticalAnswers(input);
  let assessmentStatus = TRIAGE_ASSESSMENT_STATUS.COMPLETED;

  if (missingCriticalAnswers && riskLevel !== TRIAGE_RISK_LEVEL.CRITICAL) {
    assessmentStatus = TRIAGE_ASSESSMENT_STATUS.INSUFFICIENT_INFORMATION;
    // Never let a low/moderate score stand in for a genuine assessment
    // when critical information is missing — escalate the floor to at
    // least "moderate" so the result cannot read as false reassurance.
    if (TRIAGE_RISK_RANK[riskLevel] < TRIAGE_RISK_RANK[TRIAGE_RISK_LEVEL.MODERATE]) {
      riskLevel = TRIAGE_RISK_LEVEL.MODERATE;
    }
  }

  const reasons = matchedRules.map((m) => m.matchedReason);
  if (assessmentStatus === TRIAGE_ASSESSMENT_STATUS.INSUFFICIENT_INFORMATION) {
    reasons.push(INSUFFICIENT_INFORMATION_MESSAGE);
  }
  if (reasons.length === 0) {
    reasons.push('No matching urgency indicators were found based on the information provided.');
  }

  const safeFirstAidGuidance = matchedRules
    .map((m) => {
      const rule = matchedRuleDocs.find((r) => r.ruleId === m.ruleId);
      return rule?.safeFirstAidGuidance;
    })
    .filter(Boolean);

  const recommendedActionCandidates = matchedRules
    .map((m) => {
      const rule = matchedRuleDocs.find((r) => r.ruleId === m.ruleId);
      return rule?.recommendedAction;
    })
    .filter(Boolean);

  const recommendedAction =
    recommendedActionCandidates[0] ||
    (assessmentStatus === TRIAGE_ASSESSMENT_STATUS.INSUFFICIENT_INFORMATION
      ? 'Contact a qualified veterinarian for professional assessment as soon as possible.'
      : 'Monitor your pet and contact a veterinarian if symptoms continue or worsen.');

  const clinicSearchRecommended =
    riskLevel === TRIAGE_RISK_LEVEL.HIGH ||
    riskLevel === TRIAGE_RISK_LEVEL.CRITICAL ||
    assessmentStatus === TRIAGE_ASSESSMENT_STATUS.INSUFFICIENT_INFORMATION;

  const emergencyRequestSuggested = riskLevel === TRIAGE_RISK_LEVEL.HIGH || riskLevel === TRIAGE_RISK_LEVEL.CRITICAL;

  const rulesUsed = matchedRules.map((m) => ({ ruleId: m.ruleId, version: m.version }));

  return {
    assessmentStatus,
    riskLevel,
    totalScore,
    matchedRules,
    redFlags,
    reasons,
    safeFirstAidGuidance,
    recommendedAction,
    clinicSearchRecommended,
    emergencyRequestSuggested,
    rulesetVersion: TRIAGE_ENGINE_VERSION,
    rulesUsed,
    disclaimer: TRIAGE_DISCLAIMER,
    normalizedInput: input,
  };
};
