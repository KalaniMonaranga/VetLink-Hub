import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createApplication,
  listMyApplications,
  getMyApplicationById,
  withdrawApplication,
  listApplicationsForProvider,
  getApplicationForProvider,
  reviewApplication,
  approveApplication,
  rejectApplication,
} from './adoptionApplication.service.js';

export const create = asyncHandler(async (req, res) => {
  const application = await createApplication(req.user.id, req.params.adoptionListingId, req.sanitizedBody);
  new ApiResponse(201, { application }, 'Adoption application submitted').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const applications = await listMyApplications(req.user.id);
  new ApiResponse(200, { applications }, 'Your adoption applications retrieved').send(res);
});

export const getMine = asyncHandler(async (req, res) => {
  const application = await getMyApplicationById(req.user.id, req.params.adoptionApplicationId);
  new ApiResponse(200, { application }, 'Adoption application retrieved').send(res);
});

export const withdraw = asyncHandler(async (req, res) => {
  const application = await withdrawApplication(req.user.id, req.params.adoptionApplicationId);
  new ApiResponse(200, { application }, 'Adoption application withdrawn').send(res);
});

export const listForProvider = asyncHandler(async (req, res) => {
  const applications = await listApplicationsForProvider(req.user.id);
  new ApiResponse(200, { applications }, 'Adoption applications retrieved').send(res);
});

export const getForProvider = asyncHandler(async (req, res) => {
  const application = await getApplicationForProvider(req.user.id, req.params.adoptionApplicationId);
  new ApiResponse(200, { application }, 'Adoption application retrieved').send(res);
});

export const review = asyncHandler(async (req, res) => {
  const application = await reviewApplication(req.user.id, req.params.adoptionApplicationId);
  new ApiResponse(200, { application }, 'Adoption application marked under review').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const approve = asyncHandler(async (req, res) => {
  const application = await approveApplication(req.user.id, req.params.adoptionApplicationId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'approve',
    entityType: 'adoption_application',
    entityId: application.adoptionApplicationId,
    entityMongoId: application._id,
    description: `Approved adoption application ${application.adoptionApplicationId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { application }, 'Adoption application approved').send(res);
});

export const reject = asyncHandler(async (req, res) => {
  const application = await rejectApplication(req.user.id, req.params.adoptionApplicationId, req.body.rejectionReason);

  await writeAuditLog({
    actor: req.user.id,
    action: 'reject',
    entityType: 'adoption_application',
    entityId: application.adoptionApplicationId,
    entityMongoId: application._id,
    description: `Rejected adoption application ${application.adoptionApplicationId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { application }, 'Adoption application rejected').send(res);
});
