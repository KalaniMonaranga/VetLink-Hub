import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { generateHealthRoadmap } from './healthRoadmap.service.js';

export const getRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await generateHealthRoadmap(req.user, req.params.petId, { notify: false });
  new ApiResponse(200, { roadmap }, 'Health roadmap retrieved').send(res);
});

export const regenerateRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await generateHealthRoadmap(req.user, req.params.petId, { notify: true });
  new ApiResponse(200, { roadmap }, 'Health roadmap regenerated').send(res);
});
