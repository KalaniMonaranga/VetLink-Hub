import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];
const SEX_VALUES = ['male', 'female', 'unknown'];
const WEIGHT_UNIT_VALUES = ['kg', 'lb'];

const petSchema = new mongoose.Schema(
  {
    petId: {
      type: String,
      unique: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
    },
    name: {
      type: String,
      required: [true, 'Pet name is required'],
      trim: true,
    },
    species: {
      type: String,
      enum: SPECIES_VALUES,
      required: [true, 'Species is required'],
    },
    breed: {
      type: String,
      trim: true,
    },
    sex: {
      type: String,
      enum: SEX_VALUES,
      default: 'unknown',
    },
    dateOfBirth: {
      type: Date,
    },
    colour: {
      type: String,
      trim: true,
    },
    weight: {
      value: { type: Number, min: 0 },
      unit: { type: String, enum: WEIGHT_UNIT_VALUES, default: 'kg' },
    },
    microchipNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    ownerReportedAllergies: {
      type: [String],
      default: [],
    },
    ownerReportedConditions: {
      type: [String],
      default: [],
    },
    careNotes: {
      type: String,
      trim: true,
    },
    photo: {
      url: { type: String },
      publicId: { type: String },
      mediaAssetId: { type: String },
    },
    passportCode: {
      type: String,
      unique: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

petSchema.pre('save', async function assignPetId() {
  if (this.petId) {
    return;
  }

  this.petId = await generateBusinessId('petId', 'PET');
});

petSchema.pre('save', function assignPassportCode() {
  if (this.passportCode) {
    return;
  }

  this.passportCode = crypto.randomUUID();
});

// Backs the owner pet list/detail queries (Pet.find/findOne with
// { owner, isActive }, sorted by createdAt) — previously uncovered by any
// index despite being the most frequent query against this collection.
petSchema.index({ owner: 1, isActive: 1, createdAt: -1 });

export const Pet = mongoose.model('Pet', petSchema);
