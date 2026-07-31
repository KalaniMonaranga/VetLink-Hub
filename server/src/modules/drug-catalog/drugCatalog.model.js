import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const drugCatalogSchema = new mongoose.Schema(
  {
    drugId: {
      type: String,
      unique: true,
    },
    medicationName: {
      type: String,
      required: [true, 'Medication name is required'],
      trim: true,
    },
    genericName: {
      type: String,
      trim: true,
    },
    aliases: {
      type: [String],
      default: [],
    },
    drugClass: {
      type: String,
      trim: true,
    },
    speciesRestrictions: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
    },
    disclaimer: {
      type: String,
      trim: true,
      default:
        'This is fictional demonstration drug catalog data for prototype purposes only and must not be used for real medical guidance.',
    },
    version: {
      type: Number,
      default: 1,
    },
    effectiveFrom: {
      type: Date,
      default: Date.now,
    },
    effectiveTo: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

drugCatalogSchema.pre('save', async function assignDrugId() {
  if (this.drugId) {
    return;
  }

  this.drugId = await generateBusinessId('drugCatalogId', 'DRG');
});

drugCatalogSchema.index({ medicationName: 1 });
drugCatalogSchema.index({ genericName: 1 });
drugCatalogSchema.index({ aliases: 1 });
drugCatalogSchema.index({ version: 1 });
drugCatalogSchema.index({ isActive: 1 });

export const DrugCatalog = mongoose.model('DrugCatalog', drugCatalogSchema);
