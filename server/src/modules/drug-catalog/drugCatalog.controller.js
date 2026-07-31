import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { logRuleAudit } from '../../shared/helpers/logRuleAudit.js';
import {
  createDrugCatalogItem,
  listDrugCatalogItems,
  getDrugCatalogItemById,
  updateDrugCatalogItem,
  setDrugCatalogActiveState,
} from './drugCatalog.service.js';

const auditOpts = { entityType: 'rule', idField: 'drugId' };

export const create = asyncHandler(async (req, res) => {
  const drug = await createDrugCatalogItem(req.user.id, req.sanitizedBody);
  await logRuleAudit(req, drug, { ...auditOpts, action: 'create', description: `Created drug catalog item ${drug.drugId}` });
  new ApiResponse(201, { drug }, 'Drug catalog item created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const drugs = await listDrugCatalogItems();
  new ApiResponse(200, { drugs }, 'Drug catalog retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const drug = await getDrugCatalogItemById(req.params.drugId);
  new ApiResponse(200, { drug }, 'Drug catalog item retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const drug = await updateDrugCatalogItem(req.user.id, req.params.drugId, req.sanitizedBody);
  await logRuleAudit(req, drug, { ...auditOpts, action: 'update', description: `Updated drug catalog item to version ${drug.version}` });
  new ApiResponse(200, { drug }, 'Drug catalog item updated as a new version').send(res);
});

export const activate = asyncHandler(async (req, res) => {
  const drug = await setDrugCatalogActiveState(req.user.id, req.params.drugId, true);
  await logRuleAudit(req, drug, { ...auditOpts, action: 'reactivate', description: `Activated drug catalog item ${drug.drugId}` });
  new ApiResponse(200, { drug }, 'Drug catalog item activated').send(res);
});

export const deactivate = asyncHandler(async (req, res) => {
  const drug = await setDrugCatalogActiveState(req.user.id, req.params.drugId, false);
  await logRuleAudit(req, drug, { ...auditOpts, action: 'deactivate', description: `Deactivated drug catalog item ${drug.drugId}` });
  new ApiResponse(200, { drug }, 'Drug catalog item deactivated').send(res);
});
