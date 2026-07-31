import { DrugCatalog } from './drugCatalog.model.js';
import { ApiError } from '../../core/ApiError.js';

export const createDrugCatalogItem = async (adminId, data) => {
  return DrugCatalog.create({
    ...data,
    version: 1,
    isActive: true,
    createdBy: adminId,
    updatedBy: adminId,
  });
};

export const listDrugCatalogItems = async () => {
  return DrugCatalog.find({}).sort({ medicationName: 1, version: -1 });
};

export const getDrugCatalogItemById = async (drugId) => {
  const drug = await DrugCatalog.findOne({ drugId });

  if (!drug) {
    throw ApiError.notFound('Drug catalog item not found');
  }

  return drug;
};

export const listActiveDrugCatalogItems = async () => {
  return DrugCatalog.find({ isActive: true });
};

export const updateDrugCatalogItem = async (adminId, drugId, updates) => {
  const existing = await getDrugCatalogItemById(drugId);

  const newVersion = await DrugCatalog.create({
    ...existing.toObject(),
    _id: undefined,
    drugId: undefined,
    ...updates,
    version: existing.version + 1,
    isActive: existing.isActive,
    createdBy: existing.createdBy,
    updatedBy: adminId,
    createdAt: undefined,
    updatedAt: undefined,
  });

  existing.isActive = false;
  existing.effectiveTo = new Date();
  await existing.save();

  return newVersion;
};

export const setDrugCatalogActiveState = async (adminId, drugId, isActive) => {
  const drug = await getDrugCatalogItemById(drugId);

  drug.isActive = isActive;
  drug.updatedBy = adminId;
  if (!isActive && !drug.effectiveTo) {
    drug.effectiveTo = new Date();
  }
  await drug.save();

  return drug;
};
