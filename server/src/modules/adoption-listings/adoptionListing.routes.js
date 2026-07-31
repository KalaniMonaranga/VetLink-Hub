import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  getMine,
  update,
  publish,
  close,
  markAdopted,
  search,
  getPublicById,
  listForAdmin,
  getForAdmin,
  suspendForAdmin,
} from './adoptionListing.controller.js';
import {
  validateAdoptionListingCreateInput,
  validateAdoptionListingUpdateInput,
  validateAdoptionListingIdParam,
  validateAdminAdoptionListingQuery,
  validateAdminModerationInput,
} from './adoptionListing.validator.js';

export const providerAdoptionListingRouter = Router();

providerAdoptionListingRouter.use(
  authMiddleware,
  authorizeRoles(ROLES.SERVICE_PROVIDER),
  approvedProviderMiddleware
);

providerAdoptionListingRouter.post('/', validateAdoptionListingCreateInput, create);
providerAdoptionListingRouter.get('/', listMine);
providerAdoptionListingRouter.get('/:adoptionListingId', validateAdoptionListingIdParam, getMine);
providerAdoptionListingRouter.patch(
  '/:adoptionListingId',
  validateAdoptionListingIdParam,
  validateAdoptionListingUpdateInput,
  update
);
providerAdoptionListingRouter.patch('/:adoptionListingId/publish', validateAdoptionListingIdParam, publish);
providerAdoptionListingRouter.patch('/:adoptionListingId/close', validateAdoptionListingIdParam, close);
providerAdoptionListingRouter.patch(
  '/:adoptionListingId/mark-adopted',
  validateAdoptionListingIdParam,
  markAdopted
);

export const publicAdoptionListingRouter = Router();

publicAdoptionListingRouter.get('/', search);
publicAdoptionListingRouter.get('/:adoptionListingId', validateAdoptionListingIdParam, getPublicById);

export const adminAdoptionListingRouter = Router();

adminAdoptionListingRouter.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

adminAdoptionListingRouter.get('/', validateAdminAdoptionListingQuery, listForAdmin);
adminAdoptionListingRouter.get('/:adoptionListingId', validateAdoptionListingIdParam, getForAdmin);
adminAdoptionListingRouter.patch(
  '/:adoptionListingId/suspend',
  validateAdoptionListingIdParam,
  validateAdminModerationInput,
  suspendForAdmin
);

export default providerAdoptionListingRouter;
