import { ServiceListing } from './serviceListing.model.js';
import { Provider } from '../providers/provider.model.js';
import { ApiError } from '../../core/ApiError.js';
import { SERVICE_LISTING_STATUS } from '../../shared/constants/serviceBookingStatuses.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';

export const createServiceListing = async (providerUserId, providerProfile, data) => {
  return ServiceListing.create({
    ...data,
    provider: providerUserId,
    providerProfile: providerProfile._id,
  });
};

export const listMyServiceListings = async (providerUserId) => {
  return ServiceListing.find({ provider: providerUserId }).sort({ createdAt: -1 });
};

const findMyListingOrThrow = async (providerUserId, serviceListingId) => {
  const listing = await ServiceListing.findOne({ serviceListingId, provider: providerUserId });
  if (!listing) {
    throw ApiError.notFound('Service listing not found');
  }
  return listing;
};

export const getMyServiceListingById = async (providerUserId, serviceListingId) => {
  return findMyListingOrThrow(providerUserId, serviceListingId);
};

export const updateServiceListing = async (providerUserId, serviceListingId, updates) => {
  const listing = await findMyListingOrThrow(providerUserId, serviceListingId);

  Object.assign(listing, updates);
  await listing.save();

  return listing;
};

export const publishServiceListing = async (providerUserId, serviceListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, serviceListingId);

  const missingFields = [];
  if (!listing.title) missingFields.push('title');
  if (!listing.category) missingFields.push('category');
  if (!listing.description) missingFields.push('description');
  if (!listing.supportedSpecies || listing.supportedSpecies.length === 0) missingFields.push('supportedSpecies');
  if (listing.price?.amount === undefined || listing.price.amount === null) missingFields.push('price.amount');

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot publish an incomplete service listing',
      missingFields.map((field) => `${field} is required before publishing`)
    );
  }

  listing.status = SERVICE_LISTING_STATUS.PUBLISHED;
  listing.publishedAt = new Date();
  await listing.save();

  return listing;
};

export const pauseServiceListing = async (providerUserId, serviceListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, serviceListingId);

  if (listing.status !== SERVICE_LISTING_STATUS.PUBLISHED) {
    throw ApiError.badRequest('Only published listings can be paused');
  }

  listing.status = SERVICE_LISTING_STATUS.PAUSED;
  await listing.save();

  return listing;
};

export const reactivateServiceListing = async (providerUserId, serviceListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, serviceListingId);

  if (listing.status !== SERVICE_LISTING_STATUS.PAUSED) {
    throw ApiError.badRequest('Only paused listings can be reactivated');
  }

  listing.status = SERVICE_LISTING_STATUS.PUBLISHED;
  await listing.save();

  return listing;
};

export const softDeleteServiceListing = async (providerUserId, serviceListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, serviceListingId);

  listing.isActive = false;
  listing.status = SERVICE_LISTING_STATUS.PAUSED;
  await listing.save();

  return listing;
};

const SENSITIVE_FIELDS = ['rejectionReason'];

const sanitizePublicListing = (listing) => {
  const plain = listing.toObject ? listing.toObject() : listing;
  SENSITIVE_FIELDS.forEach((field) => delete plain[field]);
  return plain;
};

export const searchMarketplaceServices = async (query) => {
  const filter = {
    status: SERVICE_LISTING_STATUS.PUBLISHED,
    isActive: true,
  };

  if (query.category) filter.category = query.category;
  if (query.species) filter.supportedSpecies = query.species;
  if (query.city) filter['address.city'] = query.city;
  if (query.district) filter['address.district'] = query.district;
  if (query.homeVisitAvailable !== undefined) {
    filter['serviceLocation.homeVisitAvailable'] = query.homeVisitAvailable === 'true';
  }
  if (query.atProviderLocation !== undefined) {
    filter['serviceLocation.atProviderLocation'] = query.atProviderLocation === 'true';
  }
  if (query.minimumPrice !== undefined || query.maximumPrice !== undefined) {
    filter['price.amount'] = {};
    if (query.minimumPrice !== undefined) filter['price.amount'].$gte = Number(query.minimumPrice);
    if (query.maximumPrice !== undefined) filter['price.amount'].$lte = Number(query.maximumPrice);
  }

  const approvedProviders = await Provider.find({ verificationStatus: VERIFICATION_STATUS.APPROVED }).select('_id');
  filter.providerProfile = { $in: approvedProviders.map((p) => p._id) };

  let useGeoQuery = false;
  let latitude;
  let longitude;

  if (query.latitude !== undefined && query.longitude !== undefined) {
    useGeoQuery = true;
    latitude = Number(query.latitude);
    longitude = Number(query.longitude);
    const radiusKm = query.radiusKm ? Number(query.radiusKm) : 25;

    filter.location = {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusKm * 1000,
      },
    };
  }

  const listings = await ServiceListing.find(filter);

  const results = listings.map((listing) => {
    const plain = sanitizePublicListing(listing);

    if (useGeoQuery && listing.location?.coordinates?.length === 2) {
      const [listingLng, listingLat] = listing.location.coordinates;
      plain.distanceKm = Math.round(haversineDistanceKm(latitude, longitude, listingLat, listingLng) * 100) / 100;
      plain.distanceType = 'approximate_straight_line';
    }

    return plain;
  });

  const sortBy = query.sortBy || (useGeoQuery ? 'distance' : 'newest');

  results.sort((a, b) => {
    switch (sortBy) {
      case 'price_low':
        return (a.price?.amount ?? 0) - (b.price?.amount ?? 0);
      case 'price_high':
        return (b.price?.amount ?? 0) - (a.price?.amount ?? 0);
      case 'distance':
        return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      case 'newest':
      default:
        return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  return results;
};

export const getPublicServiceListingById = async (serviceListingId) => {
  const listing = await ServiceListing.findOne({
    serviceListingId,
    status: SERVICE_LISTING_STATUS.PUBLISHED,
    isActive: true,
  });

  if (!listing) {
    throw ApiError.notFound('Service listing not found');
  }

  const provider = await Provider.findById(listing.providerProfile);
  if (!provider || provider.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.notFound('Service listing not found');
  }

  return sanitizePublicListing(listing);
};

export const listPublicServicesForProvider = async (providerId) => {
  const provider = await Provider.findOne({ providerId, verificationStatus: VERIFICATION_STATUS.APPROVED });
  if (!provider) {
    throw ApiError.notFound('Provider not found');
  }

  const listings = await ServiceListing.find({
    providerProfile: provider._id,
    status: SERVICE_LISTING_STATUS.PUBLISHED,
    isActive: true,
  }).sort({ createdAt: -1 });

  return listings.map(sanitizePublicListing);
};

export const listServiceListingsForAdmin = async (query) => {
  const filter = {};

  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;
  if (query.providerId) {
    const provider = await Provider.findOne({ providerId: query.providerId });
    filter.providerProfile = provider ? provider._id : null;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { serviceListingId: { $regex: escaped, $options: 'i' } },
      { title: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    ServiceListing.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    ServiceListing.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit) || 0,
    },
  };
};

export const getServiceListingForAdmin = async (serviceListingId) => {
  const listing = await ServiceListing.findOne({ serviceListingId });
  if (!listing) {
    throw ApiError.notFound('Service listing not found');
  }
  return listing;
};

export const suspendServiceListingAsAdmin = async (serviceListingId) => {
  const listing = await ServiceListing.findOne({ serviceListingId });
  if (!listing) {
    throw ApiError.notFound('Service listing not found');
  }

  listing.status = SERVICE_LISTING_STATUS.PAUSED;
  await listing.save();

  return listing;
};

export const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};
