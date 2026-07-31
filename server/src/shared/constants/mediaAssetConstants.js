export const MEDIA_ENTITY_TYPE = Object.freeze({
  PET: 'pet',
  VETERINARIAN: 'veterinarian',
  SERVICE_PROVIDER: 'service_provider',
  CLINIC: 'clinic',
  ADOPTION_LISTING: 'adoption_listing',
});

export const MEDIA_ENTITY_TYPE_VALUES = Object.values(MEDIA_ENTITY_TYPE);

export const MEDIA_PURPOSE = Object.freeze({
  PET_PROFILE_PHOTO: 'pet_profile_photo',
  VETERINARIAN_VERIFICATION_DOCUMENT: 'veterinarian_verification_document',
  PROVIDER_VERIFICATION_DOCUMENT: 'provider_verification_document',
  CLINIC_IMAGE: 'clinic_image',
  ADOPTION_LISTING_IMAGE: 'adoption_listing_image',
});

export const MEDIA_PURPOSE_VALUES = Object.values(MEDIA_PURPOSE);

export const MEDIA_ASSET_STATUS = Object.freeze({
  ACTIVE: 'active',
  REPLACED: 'replaced',
  DELETED: 'deleted',
  PENDING_DELETION: 'pending_deletion',
  UPLOAD_FAILED: 'upload_failed',
});

export const MEDIA_ASSET_STATUS_VALUES = Object.values(MEDIA_ASSET_STATUS);

export const MEDIA_RESOURCE_TYPE = Object.freeze({
  IMAGE: 'image',
  RAW: 'raw',
});

export const MEDIA_DELIVERY_TYPE = Object.freeze({
  UPLOAD: 'upload',
  AUTHENTICATED: 'authenticated',
});

// Per-purpose ceiling on simultaneously active assets. Enforced at the
// service layer before any Cloudinary call is made.
export const MEDIA_PURPOSE_MAX_ACTIVE = Object.freeze({
  [MEDIA_PURPOSE.PET_PROFILE_PHOTO]: 1,
  [MEDIA_PURPOSE.VETERINARIAN_VERIFICATION_DOCUMENT]: 5,
  [MEDIA_PURPOSE.PROVIDER_VERIFICATION_DOCUMENT]: 5,
  [MEDIA_PURPOSE.CLINIC_IMAGE]: 10,
  [MEDIA_PURPOSE.ADOPTION_LISTING_IMAGE]: 6,
});

export const PUBLIC_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const VERIFICATION_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

// Signed access URLs for private verification documents.
export const SIGNED_ACCESS_URL_TTL_SECONDS = 5 * 60;
