import { Clinic } from '../clinics/clinic.model.js';
import { isClinicOpen } from '../../shared/helpers/isClinicOpen.js';
import { haversineDistanceKm } from '../clinics/clinic.service.js';
import { CLINIC_VERIFICATION_STATUS, CLINIC_CAPACITY_STATUS } from '../../shared/constants/clinicStatuses.js';

export const MATCHING_ENGINE_VERSION = 'rule-based-v1';
export const MATCHING_DISCLAIMER =
  'Clinic matches are rule-based suggestions using approximate straight-line distance. Availability and acceptance are not guaranteed.';

const MAX_MATCHES = 10;

const scoreClinic = (clinic, { distanceKm, radiusKm, species, service }) => {
  const reasons = [];

  const distanceScore = Math.max(0, 40 * (1 - distanceKm / radiusKm));
  if (distanceKm <= 5) {
    reasons.push('Within 5 km');
  } else {
    reasons.push(`Approximately ${distanceKm.toFixed(1)} km away`);
  }

  const emergencyScore = clinic.emergencyAvailable ? 20 : 0;
  if (clinic.emergencyAvailable) {
    reasons.push('Emergency service available');
  }

  const openNow = isClinicOpen(clinic);
  const openNowScore = clinic.is24Hours ? 15 : openNow ? 15 : 0;
  if (clinic.is24Hours) {
    reasons.push('Open 24 hours');
  } else if (openNow) {
    reasons.push('Currently open');
  }

  const serviceScore = service && clinic.services.includes(service) ? 10 : 0;
  if (serviceScore > 0) {
    reasons.push(`Offers ${service.replace(/_/g, ' ')}`);
  }

  const speciesScore = species && clinic.supportedSpecies.includes(species) ? 10 : 0;
  if (speciesScore > 0) {
    reasons.push(`Supports ${species} care`);
  }

  let capacityScore = 0;
  if (clinic.capacityStatus === CLINIC_CAPACITY_STATUS.AVAILABLE) {
    capacityScore = 5;
    reasons.push('Capacity available');
  } else if (clinic.capacityStatus === CLINIC_CAPACITY_STATUS.LIMITED) {
    capacityScore = 2;
    reasons.push('Limited capacity');
  }

  const totalScore =
    distanceScore + emergencyScore + openNowScore + serviceScore + speciesScore + capacityScore;

  return {
    totalScore: Math.round(totalScore * 100) / 100,
    scoreBreakdown: {
      distanceScore: Math.round(distanceScore * 100) / 100,
      emergencyScore,
      openNowScore,
      serviceScore,
      speciesScore,
      capacityScore,
    },
    reasons,
    isOpenNow: openNow || clinic.is24Hours,
  };
};

export const findMatchingClinics = async ({
  latitude,
  longitude,
  radiusKm,
  species,
  service,
  isEmergency,
}) => {
  const filter = {
    verificationStatus: CLINIC_VERIFICATION_STATUS.APPROVED,
    isActive: true,
    operationalStatus: { $ne: 'temporarily_closed' },
    capacityStatus: { $ne: CLINIC_CAPACITY_STATUS.FULL },
    supportedSpecies: species,
    services: service,
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusKm * 1000,
      },
    },
  };

  if (isEmergency) {
    filter.emergencyAvailable = true;
    filter.services = 'emergency_care';
  }

  const clinics = await Clinic.find(filter);

  const scored = clinics.map((clinic) => {
    const [clinicLng, clinicLat] = clinic.location.coordinates;
    const distanceKm = haversineDistanceKm(latitude, longitude, clinicLat, clinicLng);

    const { totalScore, scoreBreakdown, reasons } = scoreClinic(clinic, {
      distanceKm,
      radiusKm,
      species,
      service,
      isEmergency,
    });

    return {
      clinic: clinic._id,
      clinicId: clinic.clinicId,
      name: clinic.name,
      distanceKm: Math.round(distanceKm * 100) / 100,
      totalScore,
      scoreBreakdown,
      reasons,
      matchedAt: new Date(),
    };
  });

  scored.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return a.name.localeCompare(b.name);
  });

  return scored.slice(0, MAX_MATCHES);
};
