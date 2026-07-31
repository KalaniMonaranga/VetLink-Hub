let counter = 0;

const nextId = () => {
  counter += 1;
  return counter;
};

export const resetFactoryCounter = () => {
  counter = 0;
};

export const buildUserPayload = (overrides = {}) => {
  const n = nextId();
  return {
    firstName: 'Test',
    lastName: `User${n}`,
    email: `test-user-${n}@vetlinkhub.test`,
    password: 'SecurePass123',
    role: 'owner',
    ...overrides,
  };
};

export const buildOwnerPayload = (overrides = {}) => buildUserPayload({ role: 'owner', ...overrides });

export const buildVeterinarianPayload = (overrides = {}) =>
  buildUserPayload({ role: 'veterinarian', ...overrides });

export const buildProviderPayload = (overrides = {}) =>
  buildUserPayload({ role: 'service_provider', ...overrides });

export const buildAdminPayload = (overrides = {}) => {
  const n = nextId();
  return {
    firstName: 'Admin',
    lastName: `Test${n}`,
    email: `test-admin-${n}@vetlinkhub.test`,
    password: 'AdminSecurePass123',
    role: 'admin',
    accountStatus: 'active',
    ...overrides,
  };
};

export const buildPetPayload = (overrides = {}) => {
  const n = nextId();
  return {
    name: `Pet${n}`,
    species: 'dog',
    breed: 'Mixed',
    ...overrides,
  };
};

export const buildClinicPayload = (overrides = {}) => {
  const n = nextId();
  return {
    name: `Test Clinic ${n}`,
    registrationNumber: `TEST-REG-${String(n).padStart(4, '0')}`,
    phone: '0110000000',
    ...overrides,
  };
};

export const buildSubmittableClinicPayload = (overrides = {}) => {
  const n = nextId();
  return {
    name: `Test Clinic ${n}`,
    registrationNumber: `TEST-REG-${String(n).padStart(4, '0')}`,
    phone: '0110000000',
    location: { type: 'Point', coordinates: [79.8612, 6.9271] },
    services: ['general_consultation'],
    supportedSpecies: ['dog', 'cat'],
    ...overrides,
  };
};

export const buildVeterinarianProfilePayload = (overrides = {}) => {
  const n = nextId();
  return {
    doctorRegistrationNumber: `DRN-${String(n).padStart(6, '0')}`,
    nic: `19900000${String(n).padStart(4, '0')}`,
    ...overrides,
  };
};

export const buildMedicalRecordPayload = (overrides = {}) => {
  const n = nextId();
  return {
    recordType: 'consultation',
    visitDate: new Date().toISOString(),
    chiefComplaint: `Chief complaint ${n}`,
    diagnoses: [{ name: `Diagnosis ${n}`, status: 'provisional' }],
    clinicalNotes: `Clinical notes ${n}`,
    ...overrides,
  };
};

export const buildVaccinationPayload = (overrides = {}) => {
  const n = nextId();
  return {
    vaccineName: `Vaccine ${n}`,
    administeredDate: new Date().toISOString(),
    ...overrides,
  };
};

export const buildPrescriptionPayload = (overrides = {}) => {
  const n = nextId();
  return {
    items: [
      {
        medicationName: `Medication ${n}`,
        doseText: '10mg',
        frequency: 'twice daily',
        duration: '7 days',
      },
    ],
    clinicalReason: `Clinical reason ${n}`,
    ...overrides,
  };
};

export const buildEmergencyRequestPayload = (overrides = {}) => {
  return {
    latitude: 6.9271,
    longitude: 79.8612,
    ownerReportedUrgency: 'high',
    description: 'Pet is in distress',
    ...overrides,
  };
};

export const buildAvailabilityRulePayload = (overrides = {}) => {
  return {
    service: 'general_consultation',
    dayOfWeek: 'monday',
    startTime: '00:00',
    endTime: '23:50',
    slotDurationMinutes: 30,
    ...overrides,
  };
};

export const buildServiceListingPayload = (overrides = {}) => {
  const n = nextId();
  return {
    title: `Test Service ${n}`,
    category: 'grooming',
    description: 'A test service listing',
    supportedSpecies: ['dog'],
    price: { amount: 1000, pricingUnit: 'fixed' },
    ...overrides,
  };
};

export const buildAdoptionListingPayload = (overrides = {}) => {
  const n = nextId();
  return {
    petName: `Adoptable Pet ${n}`,
    species: 'dog',
    description: 'A friendly dog looking for a home',
    ...overrides,
  };
};

export const buildAdoptionApplicationPayload = (overrides = {}) => {
  return {
    livingSituation: 'House with a yard',
    hasOtherPets: false,
    experienceWithPets: 'Owned dogs for 10 years',
    reasonForAdoption: 'Looking for a companion',
    carePlan: 'Will provide daily walks and vet checkups',
    ...overrides,
  };
};

export const buildReviewPayload = (overrides = {}) => {
  const n = nextId();
  return {
    rating: 5,
    title: `Great service ${n}`,
    comment: `Really happy with this service (${n}).`,
    ...overrides,
  };
};

// Provider availability windows (see setupFullWeekProviderAvailability) are
// enabled 00:00-23:50 Colombo-local time, but pinning the requested slot to
// whatever time-of-day the test happens to run at (the previous
// `Date.now() + 3 days` approach) meant a suite run within the last ~10
// minutes before midnight Colombo time would compute a requestedEnd past
// the 23:50 cutoff and fail with "outside available hours" — a real bug
// in the fixture, not the app. Pinning to a fixed, safely-mid-day
// Colombo-local hour removes the dependency on wall-clock time entirely.
const SAFE_COLOMBO_HOUR_UTC_OFFSET_MINUTES = 5 * 60 + 30;
const SAFE_LOCAL_HOUR = 12;

export const buildServiceBookingPayload = (overrides = {}) => {
  const threeDaysOut = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const colomboLocal = new Date(threeDaysOut.getTime() + SAFE_COLOMBO_HOUR_UTC_OFFSET_MINUTES * 60 * 1000);
  colomboLocal.setUTCHours(SAFE_LOCAL_HOUR, 0, 0, 0);
  const start = new Date(colomboLocal.getTime() - SAFE_COLOMBO_HOUR_UTC_OFFSET_MINUTES * 60 * 1000);

  return {
    requestedStart: start.toISOString(),
    ...overrides,
  };
};
