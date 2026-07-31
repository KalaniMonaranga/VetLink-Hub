import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  MEDIA_ENTITY_TYPE_VALUES,
  MEDIA_PURPOSE_VALUES,
  MEDIA_ASSET_STATUS,
  MEDIA_ASSET_STATUS_VALUES,
  MEDIA_RESOURCE_TYPE,
  MEDIA_DELIVERY_TYPE,
} from '../../shared/constants/mediaAssetConstants.js';

const mediaAssetSchema = new mongoose.Schema(
  {
    mediaAssetId: {
      type: String,
      unique: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader reference is required'],
    },
    ownerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owning user reference is required'],
    },
    entityType: {
      type: String,
      enum: MEDIA_ENTITY_TYPE_VALUES,
      required: [true, 'Entity type is required'],
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Entity reference is required'],
    },
    entityBusinessId: {
      type: String,
      required: [true, 'Entity business ID is required'],
    },
    purpose: {
      type: String,
      enum: MEDIA_PURPOSE_VALUES,
      required: [true, 'Purpose is required'],
    },
    // Never stores the API secret or the raw Cloudinary upload response —
    // only the normalized subset of fields needed to render, re-derive a
    // signed URL, or issue a deletion call later.
    cloudinaryPublicId: {
      type: String,
      required: [true, 'Cloudinary public ID is required'],
    },
    cloudinaryAssetId: {
      type: String,
    },
    resourceType: {
      type: String,
      enum: Object.values(MEDIA_RESOURCE_TYPE),
      required: [true, 'Resource type is required'],
    },
    deliveryType: {
      type: String,
      enum: Object.values(MEDIA_DELIVERY_TYPE),
      required: [true, 'Delivery type is required'],
    },
    format: {
      type: String,
    },
    originalFilename: {
      type: String,
    },
    safeFilename: {
      type: String,
    },
    bytes: {
      type: Number,
    },
    width: {
      type: Number,
    },
    height: {
      type: Number,
    },
    // Only meaningful (and only ever populated) for public "upload" delivery
    // assets. Authenticated/private documents leave this unset and must go
    // through generateAuthenticatedAssetUrl for a short-lived signed URL.
    secureUrl: {
      type: String,
    },
    folder: {
      type: String,
    },
    position: {
      type: Number,
      default: 0,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: MEDIA_ASSET_STATUS_VALUES,
      default: MEDIA_ASSET_STATUS.ACTIVE,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    deletedAt: {
      type: Date,
    },
    deletionStatus: {
      type: String,
    },
  },
  { timestamps: true }
);

mediaAssetSchema.pre('save', async function assignMediaAssetId() {
  if (this.mediaAssetId) {
    return;
  }

  this.mediaAssetId = await generateBusinessId('mediaAssetId', 'MDA');
});

mediaAssetSchema.index({ cloudinaryPublicId: 1 }, { unique: true });
mediaAssetSchema.index({ entityType: 1, entityId: 1, status: 1 });
mediaAssetSchema.index({ entityType: 1, entityId: 1, purpose: 1, position: 1, status: 1 });
mediaAssetSchema.index({ ownerUser: 1, createdAt: -1 });
mediaAssetSchema.index({ purpose: 1, status: 1 });
mediaAssetSchema.index({ deletionStatus: 1 });
mediaAssetSchema.index({ createdAt: -1 });

export const MediaAsset = mongoose.model('MediaAsset', mediaAssetSchema);
