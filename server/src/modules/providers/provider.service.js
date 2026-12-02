import { Provider, LOCATION_VISIBILITY } from './provider.model.js';
import { ServiceListing } from '../service-listings/serviceListing.model.js';
import { ProviderAvailability } from '../provider-availability/providerAvailability.model.js';
import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';
import { SERVICE_LISTING_STATUS } from '../../shared/constants/serviceBookingStatuses.js';
import { haversineDistanceKm } from '../clinics/clinic.service.js';
import { isProviderAvailableNow } from '../../shared/helpers/isProviderAvailableNow.js';
import { sendTransactionalEmailSafely } from '../email/sendTransactionalEmailSafely.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildVerificationSubmittedEmail } from '../email/templates/verificationSubmittedEmailTemplate.js';

const DRAFT_BUSINESS_NAME = 'Untitled business';
const DRAFT_PROVIDER_TYPE = 'pet_store';

const roundApproximate = (value) => Math.round(value * 100) / 100;

export const searchNearbyProviders = async (query) => {
  const latitude = Number(query.latitude);
  const longitude = Number(query.longitude);
  const radiusKm = query.radiusKm ? Number(query.radiusKm) : 25;

  const filter = {
    verificationStatus: VERIFICATION_STATUS.APPROVED,
    locationVisibility: { $ne: LOCATION_VISIBILITY.HIDDEN },
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusKm * 1000,
      },
    },
  };

  const providers = await Provider.find(filter);
  if (providers.length === 0) return [];

  const providerIds = providers.map((provider) => provider._id);

  const listingFilter = {
    providerProfile: { $in: providerIds },
    status: SERVICE_LISTING_STATUS.PUBLISHED,
    isActive: true,
  };
  if (query.category) listingFilter.category = query.category;
  if (query.mobileService !== undefined) {
    listingFilter['serviceLocation.homeVisitAvailable'] = query.mobileService === 'true';
  }

  const listings = await ServiceListing.find(listingFilter);
  const listingsByProvider = new Map();
  listings.forEach((listing) => {
    const key = String(listing.providerProfile);
    if (!listingsByProvider.has(key)) listingsByProvider.set(key, []);
    listingsByProvider.get(key).push(listing);
  });

  const availabilityDocs = await ProviderAvailability.find({ provider: { $in: providerIds } });
  const availabilityByProvider = new Map(
    availabilityDocs.map((availability) => [String(availability.provider), availability])
  );

  const results = providers
    .map((provider) => {
      const providerListings = listingsByProvider.get(String(provider._id)) || [];
      if (providerListings.length === 0) return null;

      const [providerLng, providerLat] = provider.location.coordinates;
      const distanceKm = roundApproximate(
        haversineDistanceKm(latitude, longitude, providerLat, providerLng)
      );

      const isApproximate = provider.locationVisibility === LOCATION_VISIBILITY.APPROXIMATE;
      const publicLocation = {
        type: 'Point',
        coordinates: isApproximate
          ? [Number(providerLng.toFixed(2)), Number(providerLat.toFixed(2))]
          : [providerLng, providerLat],
      };

      const availability = availabilityByProvider.get(String(provider._id));

      return {
        providerId: provider.providerId,
        businessName: provider.businessName,
        providerType: provider.providerType,
        location: publicLocation,
        distanceKm,
        distanceType: 'approximate_straight_line',
        locationVisibility: provider.locationVisibility,
        verificationStatus: provider.verificationStatus,
        availabilityStatus: isProviderAvailableNow(availability) ? 'available' : 'unavailable',
        serviceListings: providerListings.map((listing) => ({
          serviceListingId: listing.serviceListingId,
          title: listing.title,
          category: listing.category,
          supportedSpecies: listing.supportedSpecies,
          serviceLocation: listing.serviceLocation,
          price: listing.price,
        })),
      };
    })
    .filter(Boolean)
    .filter((provider) => query.availableOnly !== 'true' || provider.availabilityStatus === 'available');

  results.sort((a, b) => a.distanceKm - b.distanceKm);

  return results;
};

export const getPublicProviderById = async (providerId) => {
  const provider = await Provider.findOne({
    providerId,
    verificationStatus: VERIFICATION_STATUS.APPROVED,
    locationVisibility: { $ne: LOCATION_VISIBILITY.HIDDEN },
  });

  if (!provider) {
    throw ApiError.notFound('Provider not found');
  }

  const listings = await ServiceListing.find({
    providerProfile: provider._id,
    status: SERVICE_LISTING_STATUS.PUBLISHED,
    isActive: true,
  }).sort({ createdAt: -1 });

  const availability = await ProviderAvailability.findOne({ provider: provider._id });

  let location;
  if (provider.location?.coordinates?.length === 2) {
    const [lng, lat] = provider.location.coordinates;
    const isApproximate = provider.locationVisibility === LOCATION_VISIBILITY.APPROXIMATE;
    location = {
      type: 'Point',
      coordinates: isApproximate ? [Number(lng.toFixed(2)), Number(lat.toFixed(2))] : [lng, lat],
    };
  }

  return {
    providerId: provider.providerId,
    businessName: provider.businessName,
    providerType: provider.providerType,
    description: provider.description,
    location,
    locationVisibility: provider.locationVisibility,
    verificationStatus: provider.verificationStatus,
    availabilityStatus: isProviderAvailableNow(availability) ? 'available' : 'unavailable',
    serviceListings: listings.map((listing) => ({
      serviceListingId: listing.serviceListingId,
      title: listing.title,
      category: listing.category,
      supportedSpecies: listing.supportedSpecies,
      serviceLocation: listing.serviceLocation,
      price: listing.price,
    })),
  };
};

export const getOrCreateProviderProfile = async (userId) => {
  let provider = await Provider.findOne({ user: userId });

  if (!provider) {
    provider = await Provider.create({
      user: userId,
      businessName: DRAFT_BUSINESS_NAME,
      providerType: DRAFT_PROVIDER_TYPE,
    });
  }

  return provider;
};

export const updateProviderProfile = async (userId, updates) => {
  const provider = await getOrCreateProviderProfile(userId);

  if (
    updates.registrationNumber &&
    updates.registrationNumber !== provider.registrationNumber
  ) {
    const existing = await Provider.findOne({
      registrationNumber: updates.registrationNumber,
      _id: { $ne: provider._id },
    });
    if (existing) {
      throw ApiError.conflict('This registration number is already in use');
    }
  }

  if (updates.address) {
    updates.address = { ...provider.address?.toObject?.(), ...updates.address };
  }

  Object.assign(provider, updates);
  await provider.save();

  return provider;
};

export const submitProviderProfile = async (userId) => {
  const provider = await getOrCreateProviderProfile(userId);

  const missingFields = [];
  if (!provider.businessName || provider.businessName === DRAFT_BUSINESS_NAME) {
    missingFields.push('businessName');
  }
  if (!provider.phone) {
    missingFields.push('phone');
  }

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot submit an incomplete profile',
      missingFields.map((field) => `${field} is required before submission`)
    );
  }

  provider.submittedAt = new Date();
  await provider.save();

  const recipientUser = await User.findById(userId);
  if (recipientUser?.email) {
    const { subject, html, text } = buildVerificationSubmittedEmail({
      profileType: 'provider',
      businessId: provider.providerId,
    });

    await sendTransactionalEmailSafely({
      to: recipientUser.email,
      subject,
      html,
      text,
      templateName: EMAIL_TEMPLATE_NAMES.VERIFICATION_SUBMITTED,
      metadata: { entityType: 'provider', businessId: provider.providerId },
    });
  }

  return provider;
};
