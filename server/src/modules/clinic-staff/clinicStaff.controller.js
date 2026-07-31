import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  listClinicStaff,
  inviteClinicStaff,
  activateClinicStaff,
  deactivateClinicStaff,
  removeClinicStaff,
} from './clinicStaff.service.js';

export const list = asyncHandler(async (req, res) => {
  const staff = await listClinicStaff(req.params.clinicId);
  new ApiResponse(200, { staff }, 'Clinic staff retrieved').send(res);
});

export const invite = asyncHandler(async (req, res) => {
  const staff = await inviteClinicStaff(req.user.id, req.params.clinicId, req.body);
  new ApiResponse(201, { staff }, 'Clinic staff added').send(res);
});

export const activate = asyncHandler(async (req, res) => {
  const staff = await activateClinicStaff(req.params.clinicId, req.params.clinicStaffId);
  new ApiResponse(200, { staff }, 'Clinic staff activated').send(res);
});

export const deactivate = asyncHandler(async (req, res) => {
  const staff = await deactivateClinicStaff(req.params.clinicId, req.params.clinicStaffId);
  new ApiResponse(200, { staff }, 'Clinic staff deactivated').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  const staff = await removeClinicStaff(req.params.clinicId, req.params.clinicStaffId);
  new ApiResponse(200, { staff }, 'Clinic staff removed').send(res);
});
