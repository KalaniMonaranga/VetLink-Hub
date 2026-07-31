import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly } from '../helpers/authTestHelper.js';
import { runTriageAssessment } from '../../src/modules/triage-engine/triageEngine.service.js';

let uniqueCounter = 0;
const nextCode = (prefix) => `${prefix}_${(uniqueCounter += 1)}`;

const createRule = async (adminToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request
    .post('/api/v1/admin/triage-rules')
    .set(authHeader(adminToken))
    .send({
      title: 'Engine test rule',
      score: 20,
      riskLevel: 'moderate',
      ...overrides,
    });
  return res.body.data.rule;
};

describe('Triage Engine - risk-level algorithm', () => {
  it('forces critical when a critical red-flag rule matches', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const symptomCode = nextCode('critical_symptom');
    await createRule(adminToken, {
      title: 'Critical rule',
      riskLevel: 'critical',
      score: 100,
      symptomCodes: [symptomCode],
    });

    const result = await runTriageAssessment({ species: 'dog', symptomCodes: [symptomCode] });

    expect(result.riskLevel).toBe('critical');
    expect(result.redFlags.some((r) => r.isRedFlag)).toBe(true);
  });

  it('produces at least high when a high red-flag rule matches', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const symptomCode = nextCode('high_symptom');
    await createRule(adminToken, {
      title: 'High rule',
      riskLevel: 'high',
      score: 60,
      isRedFlag: true,
      symptomCodes: [symptomCode],
    });

    const result = await runTriageAssessment({ species: 'dog', symptomCodes: [symptomCode] });

    expect(['high', 'critical']).toContain(result.riskLevel);
  });

  it('escalates to high when multiple moderate rules match (threshold of 3)', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const codeA = nextCode('mod_a');
    const codeB = nextCode('mod_b');
    const codeC = nextCode('mod_c');
    await createRule(adminToken, { title: 'Mod A', riskLevel: 'moderate', score: 10, symptomCodes: [codeA] });
    await createRule(adminToken, { title: 'Mod B', riskLevel: 'moderate', score: 10, symptomCodes: [codeB] });
    await createRule(adminToken, { title: 'Mod C', riskLevel: 'moderate', score: 10, symptomCodes: [codeC] });

    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [codeA, codeB, codeC],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(result.riskLevel).toBe('high');
  });

  it('does not escalate for a single moderate match', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('single_mod');
    await createRule(adminToken, { title: 'Single mod', riskLevel: 'moderate', score: 10, symptomCodes: [code] });

    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(result.riskLevel).toBe('moderate');
  });

  it('produces low for a mild isolated symptom with no matching rules', async () => {
    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [nextCode('nonexistent_symptom')],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(result.riskLevel).toBe('low');
    expect(result.assessmentStatus).toBe('completed');
  });

  it('returns insufficient_information when critical answers are unknown, never a false-reassuring low result', async () => {
    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [nextCode('unrelated_symptom')],
      consciousnessStatus: 'unknown',
      breathingStatus: 'unknown',
      bleedingStatus: 'unknown',
    });

    expect(result.assessmentStatus).toBe('insufficient_information');
    expect(result.riskLevel).not.toBe('low');
    expect(result.recommendedAction.toLowerCase()).toContain('veterinar');
  });

  it('never produces insufficient_information alongside a critical result being downgraded', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('critical_with_unknowns');
    await createRule(adminToken, {
      title: 'Critical with unknowns',
      riskLevel: 'critical',
      score: 100,
      symptomCodes: [code],
    });

    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'unknown',
      breathingStatus: 'unknown',
      bleedingStatus: 'unknown',
    });

    expect(result.riskLevel).toBe('critical');
  });

  it('applies a species-specific rule only to the matching species', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('species_specific');
    await createRule(adminToken, {
      title: 'Dog-only rule',
      riskLevel: 'high',
      score: 50,
      isRedFlag: true,
      species: ['dog'],
      symptomCodes: [code],
    });

    const dogResult = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });
    const catResult = await runTriageAssessment({
      species: 'cat',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(dogResult.matchedRules.some((m) => m.title === 'Dog-only rule')).toBe(true);
    expect(catResult.matchedRules.some((m) => m.title === 'Dog-only rule')).toBe(false);
  });

  it('applies an age-specific rule only within the configured age range', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('age_specific');
    await createRule(adminToken, {
      title: 'Senior-only rule',
      riskLevel: 'moderate',
      score: 20,
      minimumAgeMonths: 84,
      symptomCodes: [code],
    });

    const seniorResult = await runTriageAssessment({
      species: 'dog',
      ageMonths: 100,
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });
    const youngResult = await runTriageAssessment({
      species: 'dog',
      ageMonths: 12,
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(seniorResult.matchedRules.some((m) => m.title === 'Senior-only rule')).toBe(true);
    expect(youngResult.matchedRules.some((m) => m.title === 'Senior-only rule')).toBe(false);
  });

  it('applies a pregnancy-specific rule only when pregnancyStatus is yes', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('pregnancy_specific');
    await createRule(adminToken, {
      title: 'Pregnancy rule',
      riskLevel: 'high',
      score: 50,
      isRedFlag: true,
      pregnancyApplicable: true,
      symptomCodes: [code],
    });

    const pregnantResult = await runTriageAssessment({
      species: 'dog',
      pregnancyStatus: 'yes',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });
    const notPregnantResult = await runTriageAssessment({
      species: 'dog',
      pregnancyStatus: 'no',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(pregnantResult.matchedRules.some((m) => m.title === 'Pregnancy rule')).toBe(true);
    expect(notPregnantResult.matchedRules.some((m) => m.title === 'Pregnancy rule')).toBe(false);
  });

  it('applies a chronic-condition rule only when the owner reports the matching condition', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('chronic_specific');
    await createRule(adminToken, {
      title: 'Chronic condition rule',
      riskLevel: 'high',
      score: 50,
      isRedFlag: true,
      chronicConditionCodes: ['diabetes'],
      symptomCodes: [code],
    });

    const withConditionResult = await runTriageAssessment({
      species: 'dog',
      chronicConditionCodes: ['diabetes'],
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });
    const withoutConditionResult = await runTriageAssessment({
      species: 'dog',
      chronicConditionCodes: [],
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(withConditionResult.matchedRules.some((m) => m.title === 'Chronic condition rule')).toBe(true);
    expect(withoutConditionResult.matchedRules.some((m) => m.title === 'Chronic condition rule')).toBe(false);
  });

  it('ignores inactive rules', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('inactive_rule');
    const rule = await createRule(adminToken, { title: 'Inactive rule', symptomCodes: [code] });
    const request = await getRequestAgent();
    await request.patch(`/api/v1/admin/triage-rules/${rule.ruleId}/deactivate`).set(authHeader(adminToken));

    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(result.matchedRules.some((m) => m.title === 'Inactive rule')).toBe(false);
  });

  it('ignores rules with a future effectiveFrom date', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('future_rule');
    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await createRule(adminToken, {
      title: 'Future rule',
      symptomCodes: [code],
      effectiveFrom: futureDate,
    });

    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(result.matchedRules.some((m) => m.title === 'Future rule')).toBe(false);
  });

  it('ignores rules with a past effectiveTo date', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('expired_rule');
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    await createRule(adminToken, {
      title: 'Expired rule',
      symptomCodes: [code],
      effectiveTo: pastDate,
    });

    const result = await runTriageAssessment({
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    });

    expect(result.matchedRules.some((m) => m.title === 'Expired rule')).toBe(false);
  });

  it('is deterministic: identical input produces identical output', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const code = nextCode('deterministic');
    await createRule(adminToken, { title: 'Deterministic rule', symptomCodes: [code] });

    const input = {
      species: 'dog',
      symptomCodes: [code],
      consciousnessStatus: 'normal',
      breathingStatus: 'normal',
      bleedingStatus: 'none',
    };

    const firstResult = await runTriageAssessment(input);
    const secondResult = await runTriageAssessment(input);

    expect(firstResult.riskLevel).toBe(secondResult.riskLevel);
    expect(firstResult.totalScore).toBe(secondResult.totalScore);
    expect(firstResult.matchedRules).toEqual(secondResult.matchedRules);
  });

  it('always includes the veterinary disclaimer', async () => {
    const result = await runTriageAssessment({ species: 'dog' });

    expect(result.disclaimer).toContain('not a veterinary diagnosis');
  });

  it('never includes medication or dosage guidance in the response', async () => {
    const result = await runTriageAssessment({ species: 'dog', symptomCodes: ['vomiting'] });
    const serialized = JSON.stringify(result).toLowerCase();

    expect(serialized).not.toContain('dosage');
    expect(serialized).not.toContain('mg/kg');
  });
});
