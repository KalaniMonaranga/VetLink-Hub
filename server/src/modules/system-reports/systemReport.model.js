import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { REPORT_TYPE_VALUES, REPORT_FORMAT_VALUES } from '../../shared/constants/reportTypes.js';
import { REPORT_STATUS, REPORT_STATUS_VALUES } from '../../shared/constants/reportStatuses.js';

const systemReportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      unique: true,
    },
    reportType: {
      type: String,
      enum: REPORT_TYPE_VALUES,
      required: [true, 'reportType is required'],
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'requestedBy is required'],
    },
    requestedBySnapshot: {
      userId: String,
      firstName: String,
      lastName: String,
      email: String,
    },

    parameters: {
      startDate: Date,
      endDate: Date,
      interval: String,
      filters: mongoose.Schema.Types.Mixed,
    },

    format: {
      type: String,
      enum: REPORT_FORMAT_VALUES,
      default: 'json',
    },

    status: {
      type: String,
      enum: REPORT_STATUS_VALUES,
      default: REPORT_STATUS.GENERATING,
    },

    summary: { type: mongoose.Schema.Types.Mixed },
    rowCount: { type: Number, default: 0 },

    generatedAt: { type: Date },
    failureReason: { type: String, trim: true },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

systemReportSchema.pre('save', async function assignReportId() {
  if (this.reportId) {
    return;
  }

  this.reportId = await generateBusinessId('systemReportId', 'RPT');
});

systemReportSchema.index({ reportType: 1 });
systemReportSchema.index({ status: 1 });
systemReportSchema.index({ format: 1 });
systemReportSchema.index({ createdAt: -1 });

export const SystemReport = mongoose.model('SystemReport', systemReportSchema);
