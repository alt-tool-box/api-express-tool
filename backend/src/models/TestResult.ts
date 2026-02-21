import mongoose, { Schema } from 'mongoose';

export interface IAssertion {
  name: string;
  passed: boolean;
  error?: string;
}

export interface ITestResult extends mongoose.Document {
  executionId: string;
  requestId: string;
  collectionId: string;
  userId: string;
  status: 'passed' | 'failed' | 'error';
  duration: number;
  assertions: IAssertion[];
  response: {
    status: number;
    statusText: string;
    data: any;
    headers: any;
    time: number;
  };
  logs: string[];
  createdAt: Date;
}

const TestResultSchema = new Schema<ITestResult>(
  {
    executionId: {
      type: String,
      required: true,
      index: true,
    },
    requestId: {
      type: String,
      required: true,
      ref: 'Request',
    },
    collectionId: {
      type: String,
      required: true,
      ref: 'Collection',
    },
    userId: {
      type: String,
      required: true,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['passed', 'failed', 'error'],
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    assertions: [
      {
        name: String,
        passed: Boolean,
        error: String,
      },
    ],
    response: Schema.Types.Mixed,
    logs: [String],
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

TestResultSchema.index({ userId: 1, createdAt: -1 });
TestResultSchema.index({ collectionId: 1 });

export default mongoose.model<ITestResult>('TestResult', TestResultSchema);

