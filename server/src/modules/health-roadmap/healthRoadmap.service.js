import { Pet } from '../pets/pet.model.js';
import { Vaccination } from '../vaccinations/vaccination.model.js';
import { WeightRecord } from '../weight-records/weightRecord.model.js';
import { listActiveVaccinationRules } from '../vaccination-rules/vaccinationRule.service.js';
import { listActiveBreedHealthRules } from '../breed-health-rules/breedHealthRule.service.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { ApiError } from '../../core/ApiError.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';
import { ROADMAP_EVENT_STATUS, ROADMAP_EVENT_PRIORITY } from '../../shared/constants/roadmapStatuses.js';

const ROADMAP_DISCLAIMER =
  'This health roadmap is generated from configurable demonstration rules for prototype purposes only. It does not diagnose illness or recommend medication, and does not replace advice from a licensed veterinarian.';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ageInWeeks = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  return Math.floor((Date.now() - new Date(dateOfBirth).getTime()) / (7 * MS_PER_DAY));
};

const ageInMonths = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  return Math.floor((Date.now() - new Date(dateOfBirth).getTime()) / (30 * MS_PER_DAY));
};

const resolveDueStatus = (dueDate) => {
  const now = new Date();
  const daysUntilDue = (new Date(dueDate).getTime() - now.getTime()) / MS_PER_DAY;

  if (daysUntilDue < 0) return ROADMAP_EVENT_STATUS.OVERDUE;
  if (daysUntilDue <= 30) return ROADMAP_EVENT_STATUS.DUE_SOON;
  return ROADMAP_EVENT_STATUS.UPCOMING;
};

const findAccessiblePet = async (requestingUser, petId) => {
  const pet = await Pet.findOne({ petId, isActive: true });

  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }

  if (requestingUser.role === 'owner') {
    if (String(pet.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Pet not found');
    }
  } else if (requestingUser.role === 'veterinarian') {
    const grant = await findValidAccessGrant(pet._id, requestingUser.id);
    if (!grant) {
      throw ApiError.forbidden('You do not have an active access grant for this pet');
    }
  } else {
    throw ApiError.forbidden('You do not have permission to view this health roadmap');
  }

  return pet;
};

const buildVaccinationEvents = async (pet, vaccinations) => {
  const activeRules = await listActiveVaccinationRules(pet.species);
  const petAgeWeeks = ageInWeeks(pet.dateOfBirth);

  const completedEvents = [];
  const upcomingEvents = [];
  const overdueEvents = [];

  vaccinations.forEach((vaccination) => {
    completedEvents.push({
      eventType: 'vaccination',
      title: `${vaccination.vaccineName} administered`,
      description: `Recorded on ${new Date(vaccination.administeredDate).toDateString()} (${vaccination.verificationStatus}).`,
      dueDate: vaccination.administeredDate,
      status: ROADMAP_EVENT_STATUS.COMPLETED,
      sourceRuleId: null,
      priority: ROADMAP_EVENT_PRIORITY.NORMAL,
    });

    if (vaccination.nextDueDate) {
      const status = resolveDueStatus(vaccination.nextDueDate);
      const event = {
        eventType: 'vaccination',
        title: `${vaccination.vaccineName} booster due`,
        description: `Next dose due based on the previous administration on ${new Date(vaccination.administeredDate).toDateString()}.`,
        dueDate: vaccination.nextDueDate,
        status,
        sourceRuleId: null,
        priority: status === ROADMAP_EVENT_STATUS.OVERDUE ? ROADMAP_EVENT_PRIORITY.HIGH : ROADMAP_EVENT_PRIORITY.NORMAL,
      };

      if (status === ROADMAP_EVENT_STATUS.OVERDUE) {
        overdueEvents.push(event);
      } else {
        upcomingEvents.push(event);
      }
    }
  });

  const recordedVaccineCodes = new Set(
    vaccinations.filter((v) => v.vaccineCode).map((v) => v.vaccineCode)
  );

  activeRules.forEach((rule) => {
    if (rule.breed && pet.breed && rule.breed.toLowerCase() !== pet.breed.toLowerCase()) {
      return;
    }

    if (petAgeWeeks === null) return;
    if (rule.minimumAgeWeeks !== undefined && petAgeWeeks < rule.minimumAgeWeeks) return;

    const alreadyRecorded = rule.vaccineCode && recordedVaccineCodes.has(rule.vaccineCode);
    if (alreadyRecorded) return;

    const dueDate = new Date(
      (pet.dateOfBirth ? new Date(pet.dateOfBirth).getTime() : Date.now()) +
        (rule.minimumAgeWeeks || 0) * 7 * MS_PER_DAY
    );

    const status = resolveDueStatus(dueDate);
    const event = {
      eventType: 'vaccination',
      title: `${rule.vaccineName} recommended`,
      description: rule.description || `Recommended by active rule ${rule.ruleId} (v${rule.version}).`,
      dueDate,
      status,
      sourceRuleId: rule.ruleId,
      priority: rule.required ? ROADMAP_EVENT_PRIORITY.HIGH : ROADMAP_EVENT_PRIORITY.NORMAL,
    };

    if (status === ROADMAP_EVENT_STATUS.OVERDUE) {
      overdueEvents.push(event);
    } else {
      upcomingEvents.push(event);
    }
  });

  return { completedEvents, upcomingEvents, overdueEvents };
};

const buildWeightSection = (weightRecords) => {
  if (weightRecords.length === 0) {
    return { history: [], trend: 'insufficient_data' };
  }

  const history = weightRecords.map((record) => ({
    weightRecordId: record.weightRecordId,
    weightKg: record.weightKg,
    recordedAt: record.recordedAt,
    isVerified: record.isVerified,
  }));

  let trend;
  if (weightRecords.length >= 2) {
    const first = weightRecords[0].weightKg;
    const last = weightRecords[weightRecords.length - 1].weightKg;
    const change = last - first;
    const changePercent = (change / first) * 100;

    if (changePercent > 5) trend = 'increasing';
    else if (changePercent < -5) trend = 'decreasing';
    else trend = 'stable';
  } else {
    trend = 'insufficient_data';
  }

  return { history, trend };
};

const buildBreedAwarenessSection = async (pet) => {
  if (!pet.breed) return [];

  const rules = await listActiveBreedHealthRules(pet.species, pet.breed);
  const petAgeMonths = ageInMonths(pet.dateOfBirth);

  return rules
    .filter((rule) => {
      if (petAgeMonths === null) return true;
      if (rule.minimumAgeMonths !== undefined && petAgeMonths < rule.minimumAgeMonths) return false;
      if (rule.maximumAgeMonths !== undefined && petAgeMonths > rule.maximumAgeMonths) return false;
      return true;
    })
    .map((rule) => ({
      eventType: 'breed_health',
      title: rule.title,
      description: rule.description,
      dueDate: null,
      status: ROADMAP_EVENT_STATUS.INFORMATIONAL,
      sourceRuleId: rule.ruleId,
      priority: rule.severity === 'important' ? ROADMAP_EVENT_PRIORITY.HIGH : ROADMAP_EVENT_PRIORITY.NORMAL,
      severity: rule.severity,
      disclaimer: rule.disclaimer,
    }));
};

const notifyForVaccinationEvents = async (pet, upcomingEvents, overdueEvents) => {
  const notifyEvents = async (events, type, titlePrefix) => {
    for (const event of events) {
      await createNotificationIfNotDuplicate({
        recipient: pet.owner,
        type,
        title: `${titlePrefix}: ${event.title}`,
        message: event.description,
        relatedPet: pet._id,
        relatedEntityType: 'vaccination_roadmap_event',
        relatedEntityId: `${pet.petId}-${event.title}`,
        scheduledFor: new Date(),
      });
    }
  };

  await notifyEvents(
    upcomingEvents.filter((e) => e.status === ROADMAP_EVENT_STATUS.DUE_SOON),
    'vaccination_due',
    'Vaccination due soon'
  );

  await notifyEvents(overdueEvents, 'vaccination_overdue', 'Vaccination overdue');
};

export const generateHealthRoadmap = async (requestingUser, petId, { notify = true } = {}) => {
  const pet = await findAccessiblePet(requestingUser, petId);

  const [vaccinations, weightRecords] = await Promise.all([
    Vaccination.find({ pet: pet._id, isActive: true }).sort({ administeredDate: -1 }),
    WeightRecord.find({ pet: pet._id }).sort({ recordedAt: 1 }),
  ]);

  const { completedEvents, upcomingEvents, overdueEvents } = await buildVaccinationEvents(
    pet,
    vaccinations
  );

  const weightSection = buildWeightSection(weightRecords);
  const breedAwareness = await buildBreedAwarenessSection(pet);

  if (notify) {
    await notifyForVaccinationEvents(pet, upcomingEvents, overdueEvents);
  }

  return {
    petSummary: {
      petId: pet.petId,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      sex: pet.sex,
      dateOfBirth: pet.dateOfBirth,
      ageWeeks: ageInWeeks(pet.dateOfBirth),
    },
    vaccinationStatus: {
      totalRecorded: vaccinations.length,
      verifiedCount: vaccinations.filter((v) => v.verificationStatus === 'verified').length,
      unverifiedCount: vaccinations.filter((v) => v.verificationStatus === 'unverified').length,
    },
    upcomingVaccinationEvents: upcomingEvents,
    overdueVaccinationEvents: overdueEvents,
    weightHistory: weightSection,
    breedHealthAwareness: breedAwareness,
    completedHealthEvents: completedEvents,
    disclaimer: ROADMAP_DISCLAIMER,
    generatedAt: new Date(),
  };
};
