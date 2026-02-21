import mongoose, { Schema } from 'mongoose';
import { IAPIAnalysisReport } from '../types';

const APIAnalysisReportSchema = new Schema<IAPIAnalysisReport>(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
    },
    url: {
      type: String,
      required: true,
    },
    analysisType: {
      type: String,
      enum: ['firewall', 'validation', 'parameters', 'metadata'],
      required: true,
    },
    results: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Indexes for faster queries
APIAnalysisReportSchema.index({ userId: 1 });
APIAnalysisReportSchema.index({ url: 1 });
APIAnalysisReportSchema.index({ analysisType: 1 });

export default mongoose.model<IAPIAnalysisReport>(
  'APIAnalysisReport',
  APIAnalysisReportSchema
);

