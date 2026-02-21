import mongoose, { Schema } from 'mongoose';

export interface IExecutionRun extends mongoose.Document {
  _id: string;
  collectionId: string;
  environmentId?: string;
  userId: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  totalRequests: number;
  completedRequests: number;
  passedTests: number;
  failedTests: number;
  startedAt: Date;
  completedAt?: Date;
  duration?: number;
  dataFile?: string;
  iterations: number;
  createdAt: Date;
}

const ExecutionRunSchema = new Schema<IExecutionRun>(
  {
    collectionId: {
      type: String,
      required: true,
      ref: 'Collection',
      index: true,
    },
    environmentId: {
      type: String,
      ref: 'Environment',
    },
    userId: {
      type: String,
      required: true,
      ref: 'User',
      index: true,
    },
    status: {
      type: String,
      enum: ['running', 'completed', 'failed', 'cancelled'],
      default: 'running',
    },
    totalRequests: {
      type: Number,
      default: 0,
    },
    completedRequests: {
      type: Number,
      default: 0,
    },
    passedTests: {
      type: Number,
      default: 0,
    },
    failedTests: {
      type: Number,
      default: 0,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    duration: Number,
    dataFile: String,
    iterations: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default mongoose.model<IExecutionRun>('ExecutionRun', ExecutionRunSchema);

