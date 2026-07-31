import { AdoptionListing } from './adoptionListing.model.js';
import { ApiError } from '../../core/ApiError.js';
import { ADOPTION_LISTING_STATUS } from '../../shared/constants/adoptionStatuses.js';

export const createAdoptionListing = async (providerUserId, providerProfile, data) => {
  if (providerProfile.providerType !== 'adoption_center') {
    throw ApiError.forbidden('Only adoption centre providers can create adoption listings');
  }

  return AdoptionListing.create({
    ...data,
    provider: providerUserId,
    providerProfile: providerProfile._id,
  });
};

export const listMyAdoptionListings = async (providerUserId) => {
  return AdoptionListing.find({ provider: providerUserId }).sort({ createdAt: -1 });
};

const findMyListingOrThrow = async (providerUserId, adoptionListingId) => {
  const listing = await AdoptionListing.findOne({ adoptionListingId, provider: providerUserId });
  if (!listing) {
    throw ApiError.notFound('Adoption listing not found');
  }
  return listing;
};

export const getMyAdoptionListingById = async (providerUserId, adoptionListingId) => {
  return findMyListingOrThrow(providerUserId, adoptionListingId);
};

export const updateAdoptionListing = async (providerUserId, adoptionListingId, updates) => {
  const listing = await findMyListingOrThrow(providerUserId, adoptionListingId);

  Object.assign(listing, updates);
  await listing.save();

  return listing;
};

export const publishAdoptionListing = async (providerUserId, adoptionListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, adoptionListingId);

  const missingFields = [];
  if (!listing.petName) missingFields.push('petName');
  if (!listing.species) missingFields.push('species');
  if (!listing.description) missingFields.push('description');

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot publish an incomplete adoption listing',
      missingFields.map((field) => `${field} is required before publishing`)
    );
  }

  listing.status = ADOPTION_LISTING_STATUS.PUBLISHED;
  listing.publishedAt = new Date();
  await listing.save();

  return listing;
};

export const closeAdoptionListing = async (providerUserId, adoptionListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, adoptionListingId);

  listing.status = ADOPTION_LISTING_STATUS.CLOSED;
  await listing.save();

  return listing;
};

export const markAdoptionListingAdopted = async (providerUserId, adoptionListingId) => {
  const listing = await findMyListingOrThrow(providerUserId, adoptionListingId);

  if (listing.status !== ADOPTION_LISTING_STATUS.RESERVED) {
    throw ApiError.badRequest('Only reserved listings can be marked as adopted');
  }

  listing.status = ADOPTION_LISTING_STATUS.ADOPTED;
  listing.adoptedAt = new Date();
  await listing.save();

  return listing;
};

export const searchPublicAdoptionListings = async (query) => {
  const filter = {
    status: ADOPTION_LISTING_STATUS.PUBLISHED,
    isActive: true,
  };

  if (query.species) filter.species = query.species;
  if (query.breed) filter.breed = query.breed;
  if (query.sex) filter.sex = query.sex;
  if (query.city) filter['location.city'] = query.city;
  if (query.district) filter['location.district'] = query.district;
  if (query.maximumFee !== undefined) {
    filter['adoptionFee.amount'] = { $lte: Number(query.maximumFee) };
  }

  const listings = await AdoptionListing.find(filter);

  const sortBy = query.sortBy || 'newest';
  listings.sort((a, b) => {
    switch (sortBy) {
      case 'fee_low':
        return (a.adoptionFee?.amount ?? 0) - (b.adoptionFee?.amount ?? 0);
      case 'fee_high':
        return (b.adoptionFee?.amount ?? 0) - (a.adoptionFee?.amount ?? 0);
      case 'newest':
      default:
        return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  return listings;
};

export const listAdoptionListingsForAdmin = async (query) => {
  const filter = {};

  if (query.species) filter.species = query.species;
  if (query.status) filter.status = query.status;
  if (query.providerId) {
    const { Provider } = await import('../providers/provider.model.js');
    const provider = await Provider.findOne({ providerId: query.providerId });
    filter.providerProfile = provider ? provider._id : null;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { adoptionListingId: { $regex: escaped, $options: 'i' } },
      { petName: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    AdoptionListing.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    AdoptionListing.countDocuments(filter),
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

export const getAdoptionListingForAdmin = async (adoptionListingId) => {
  const listing = await AdoptionListing.findOne({ adoptionListingId });
  if (!listing) {
    throw ApiError.notFound('Adoption listing not found');
  }
  return listing;
};

export const suspendAdoptionListingAsAdmin = async (adoptionListingId) => {
  const listing = await AdoptionListing.findOne({ adoptionListingId });
  if (!listing) {
    throw ApiError.notFound('Adoption listing not found');
  }

  listing.status = ADOPTION_LISTING_STATUS.CLOSED;
  await listing.save();

  return listing;
};

export const getPublicAdoptionListingById = async (adoptionListingId) => {
  const listing = await AdoptionListing.findOne({
    adoptionListingId,
    status: ADOPTION_LISTING_STATUS.PUBLISHED,
    isActive: true,
  });

  if (!listing) {
    throw ApiError.notFound('Adoption listing not found');
  }

  return listing;
};
