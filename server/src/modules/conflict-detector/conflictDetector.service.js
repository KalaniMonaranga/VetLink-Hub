import { Pet } from '../pets/pet.model.js';
import { MedicalRecord } from '../medical-records/medicalRecord.model.js';
import { Prescription } from '../prescriptions/prescription.model.js';
import { listActiveConflictRules } from '../conflict-rules/conflictRule.service.js';
import { listActiveDrugCatalogItems } from '../drug-catalog/drugCatalog.service.js';
import { CONFLICT_TYPE } from '../../shared/constants/conflictTypes.js';
import { CONFLICT_SEVERITY, SEVERITY_RANK } from '../../shared/constants/conflictSeverities.js';
import { PRESCRIPTION_STATUS } from '../../shared/constants/prescriptionStatuses.js';
import { MEDICAL_RECORD_STATUS } from '../../shared/constants/medicalRecordStatuses.js';
import { DIAGNOSIS_STATUS } from '../../shared/constants/medicalRecordTypes.js';

export const PROTOTYPE_CONFLICT_DISCLAIMER =
  'Prototype conflict warnings require veterinarian review and do not replace professional clinical judgement.';

const normalize = (value) => (value || '').toString().trim().toLowerCase();

const buildDrugAliasLookup = (drugCatalogItems) => {
  const lookup = new Map();

  drugCatalogItems.forEach((drug) => {
    const names = [drug.medicationName, drug.genericName, ...(drug.aliases || [])]
      .filter(Boolean)
      .map(normalize);

    names.forEach((name) => lookup.set(name, drug));
  });

  return lookup;
};

const resolveDrugCode = (item, drugLookup) => {
  if (item.drugCode) return item.drugCode;

  const matchedDrug = drugLookup.get(normalize(item.medicationName));
  return matchedDrug ? matchedDrug.drugId : null;
};

const gatherPetClinicalContext = async (pet) => {
  const [signedMedicalRecords, activeSignedPrescriptions] = await Promise.all([
    MedicalRecord.find({
      pet: pet._id,
      status: MEDICAL_RECORD_STATUS.SIGNED,
      isDeleted: false,
    }),
    Prescription.find({
      pet: pet._id,
      status: PRESCRIPTION_STATUS.SIGNED,
      isDeleted: false,
    }),
  ]);

  const observedAllergies = new Set(
    (pet.ownerReportedAllergies || []).map(normalize)
  );
  signedMedicalRecords.forEach((record) => {
    (record.allergiesObserved || []).forEach((allergy) => observedAllergies.add(normalize(allergy)));
  });

  const observedConditions = new Set(
    (pet.ownerReportedConditions || []).map(normalize)
  );
  signedMedicalRecords.forEach((record) => {
    (record.diagnoses || [])
      .filter((diagnosis) => diagnosis.status === DIAGNOSIS_STATUS.CONFIRMED)
      .forEach((diagnosis) => observedConditions.add(normalize(diagnosis.name)));
  });

  const existingMedications = activeSignedPrescriptions.flatMap((prescription) =>
    (prescription.items || []).map((item) => ({
      medicationName: item.medicationName,
      drugCode: item.drugCode,
      prescriptionId: prescription.prescriptionId,
    }))
  );

  return { observedAllergies, observedConditions, existingMedications };
};

const buildAlert = ({
  pet,
  ownerId,
  veterinarianId,
  rule,
  conflictType,
  severity,
  title,
  description,
  proposedMedication,
  existingMedication,
  evidenceSnapshot,
}) => ({
  pet: pet._id,
  owner: ownerId,
  veterinarian: veterinarianId,
  proposedMedication: proposedMedication || null,
  existingMedication: existingMedication || null,
  conflictRule: rule ? rule._id : null,
  ruleId: rule ? rule.ruleId : null,
  ruleVersion: rule ? rule.version : null,
  conflictType,
  severity,
  title,
  description,
  evidenceSnapshot,
});

const detectDuplicateProposedMedications = (items, pet, ownerId, veterinarianId) => {
  const alerts = [];
  const seen = new Map();

  items.forEach((item, index) => {
    const key = normalize(item.medicationName);
    if (!key) return;

    if (seen.has(key)) {
      alerts.push(
        buildAlert({
          pet,
          ownerId,
          veterinarianId,
          rule: null,
          conflictType: CONFLICT_TYPE.DUPLICATE_THERAPY,
          severity: CONFLICT_SEVERITY.WARNING,
          title: `Duplicate medication: ${item.medicationName}`,
          description: `${item.medicationName} appears more than once in this prescription.`,
          proposedMedication: item.medicationName,
          existingMedication: items[seen.get(key)].medicationName,
          evidenceSnapshot: { duplicateIndexes: [seen.get(key), index] },
        })
      );
    } else {
      seen.set(key, index);
    }
  });

  return alerts;
};

const detectDrugDrugConflicts = (items, existingMedications, activeRules, drugLookup, pet, ownerId, veterinarianId) => {
  const alerts = [];

  const proposedCodes = items.map((item) => ({
    item,
    code: resolveDrugCode(item, drugLookup),
  }));

  const existingCodes = existingMedications.map((med) => ({
    med,
    code: med.drugCode || (drugLookup.get(normalize(med.medicationName))?.drugId ?? null),
  }));

  const drugDrugRules = activeRules.filter((rule) => rule.conflictType === CONFLICT_TYPE.DRUG_DRUG);

  drugDrugRules.forEach((rule) => {
    const ruleCodes = (rule.medicationCodes || []).map(normalize);
    if (ruleCodes.length < 2) return;

    const matchesInProposed = proposedCodes.filter(({ code }) => code && ruleCodes.includes(normalize(code)));
    const matchesInExisting = existingCodes.filter(({ code }) => code && ruleCodes.includes(normalize(code)));

    const allMatches = [
      ...matchesInProposed.map((m) => ({ name: m.item.medicationName, source: 'proposed' })),
      ...matchesInExisting.map((m) => ({ name: m.med.medicationName, source: 'existing' })),
    ];

    const distinctCodesMatched = new Set(
      [...matchesInProposed.map((m) => normalize(m.code)), ...matchesInExisting.map((m) => normalize(m.code))]
    );

    if (distinctCodesMatched.size >= 2 && allMatches.length >= 2) {
      alerts.push(
        buildAlert({
          pet,
          ownerId,
          veterinarianId,
          rule,
          conflictType: CONFLICT_TYPE.DRUG_DRUG,
          severity: rule.severity,
          title: rule.title,
          description: rule.description || rule.veterinarianGuidance,
          proposedMedication: allMatches[0]?.name,
          existingMedication: allMatches[1]?.name,
          evidenceSnapshot: { matches: allMatches },
        })
      );
    }
  });

  return alerts;
};

const detectDrugAllergyConflicts = (items, observedAllergies, activeRules, drugLookup, pet, ownerId, veterinarianId) => {
  const alerts = [];
  const allergyRules = activeRules.filter((rule) => rule.conflictType === CONFLICT_TYPE.DRUG_ALLERGY);

  items.forEach((item) => {
    const code = resolveDrugCode(item, drugLookup);
    const itemNameNormalized = normalize(item.medicationName);

    allergyRules.forEach((rule) => {
      const ruleCodes = (rule.medicationCodes || []).map(normalize);
      const codeMatches = code && ruleCodes.includes(normalize(code));
      const nameMatches = ruleCodes.includes(itemNameNormalized);

      if (!codeMatches && !nameMatches) return;

      const ruleAllergyTerms = (rule.allergyTerms || []).map(normalize);
      const matchedAllergy = ruleAllergyTerms.find((term) => observedAllergies.has(term));

      if (matchedAllergy) {
        alerts.push(
          buildAlert({
            pet,
            ownerId,
            veterinarianId,
            rule,
            conflictType: CONFLICT_TYPE.DRUG_ALLERGY,
            severity: rule.severity,
            title: rule.title,
            description: rule.description || rule.veterinarianGuidance,
            proposedMedication: item.medicationName,
            existingMedication: null,
            evidenceSnapshot: { matchedAllergy },
          })
        );
      }
    });
  });

  return alerts;
};

const detectDrugConditionConflicts = (items, observedConditions, activeRules, drugLookup, pet, ownerId, veterinarianId) => {
  const alerts = [];
  const conditionRules = activeRules.filter((rule) => rule.conflictType === CONFLICT_TYPE.DRUG_CONDITION);

  items.forEach((item) => {
    const code = resolveDrugCode(item, drugLookup);
    const itemNameNormalized = normalize(item.medicationName);

    conditionRules.forEach((rule) => {
      const ruleCodes = (rule.medicationCodes || []).map(normalize);
      const codeMatches = code && ruleCodes.includes(normalize(code));
      const nameMatches = ruleCodes.includes(itemNameNormalized);

      if (!codeMatches && !nameMatches) return;

      const ruleConditionTerms = (rule.conditionTerms || []).map(normalize);
      const matchedCondition = ruleConditionTerms.find((term) => observedConditions.has(term));

      if (matchedCondition) {
        alerts.push(
          buildAlert({
            pet,
            ownerId,
            veterinarianId,
            rule,
            conflictType: CONFLICT_TYPE.DRUG_CONDITION,
            severity: rule.severity,
            title: rule.title,
            description: rule.description || rule.veterinarianGuidance,
            proposedMedication: item.medicationName,
            existingMedication: null,
            evidenceSnapshot: { matchedCondition },
          })
        );
      }
    });
  });

  return alerts;
};

const detectSpeciesRestrictionConflicts = (items, pet, activeRules, drugLookup, ownerId, veterinarianId) => {
  const alerts = [];
  const speciesRules = activeRules.filter((rule) => rule.conflictType === CONFLICT_TYPE.SPECIES_RESTRICTION);

  items.forEach((item) => {
    const code = resolveDrugCode(item, drugLookup);
    const itemNameNormalized = normalize(item.medicationName);

    speciesRules.forEach((rule) => {
      const ruleCodes = (rule.medicationCodes || []).map(normalize);
      const codeMatches = code && ruleCodes.includes(normalize(code));
      const nameMatches = ruleCodes.includes(itemNameNormalized);

      if (!codeMatches && !nameMatches) return;

      const restrictedSpecies = (rule.applicableSpecies || []).map(normalize);
      if (restrictedSpecies.includes(normalize(pet.species))) {
        alerts.push(
          buildAlert({
            pet,
            ownerId,
            veterinarianId,
            rule,
            conflictType: CONFLICT_TYPE.SPECIES_RESTRICTION,
            severity: rule.severity,
            title: rule.title,
            description: rule.description || rule.veterinarianGuidance,
            proposedMedication: item.medicationName,
            existingMedication: null,
            evidenceSnapshot: { species: pet.species },
          })
        );
      }
    });
  });

  return alerts;
};

export const runConflictDetection = async ({ pet, ownerId, veterinarianId, items }) => {
  const [activeRules, drugCatalogItems, clinicalContext] = await Promise.all([
    listActiveConflictRules(),
    listActiveDrugCatalogItems(),
    gatherPetClinicalContext(pet),
  ]);

  const drugLookup = buildDrugAliasLookup(drugCatalogItems);
  const { observedAllergies, observedConditions, existingMedications } = clinicalContext;

  const alerts = [
    ...detectDuplicateProposedMedications(items, pet, ownerId, veterinarianId),
    ...detectDrugDrugConflicts(items, existingMedications, activeRules, drugLookup, pet, ownerId, veterinarianId),
    ...detectDrugAllergyConflicts(items, observedAllergies, activeRules, drugLookup, pet, ownerId, veterinarianId),
    ...detectDrugConditionConflicts(items, observedConditions, activeRules, drugLookup, pet, ownerId, veterinarianId),
    ...detectSpeciesRestrictionConflicts(items, pet, activeRules, drugLookup, ownerId, veterinarianId),
  ];

  const highestSeverity = alerts.reduce((highest, alert) => {
    return SEVERITY_RANK[alert.severity] > SEVERITY_RANK[highest] ? alert.severity : highest;
  }, 'none');

  const hasCriticalConflict = alerts.some((alert) => alert.severity === CONFLICT_SEVERITY.CRITICAL);

  const rulesUsed = [
    ...new Set(
      alerts.filter((a) => a.ruleId).map((a) => JSON.stringify({ ruleId: a.ruleId, version: a.ruleVersion }))
    ),
  ].map((s) => JSON.parse(s));

  return {
    summary: {
      totalAlerts: alerts.length,
      highestSeverity,
      hasCriticalConflict,
    },
    alerts,
    rulesUsed,
    disclaimer: PROTOTYPE_CONFLICT_DISCLAIMER,
  };
};

export const findAccessiblePetForConflictCheck = async (petId) => {
  return Pet.findOne({ petId, isActive: true });
};
