import mongoose, { Schema } from 'mongoose';

export interface ISchedule extends mongoose.Document {
  userId: string;
  collectionId: string;
  environmentId?: string;
  name: string;
  cronExpression: string;
  enabled: boolean;
  lastRun?: Date;
  nextRun?: Date;
  notifications: {
    email?: boolean;
    slack?: string;
    webhook?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ScheduleSchema = new Schema<ISchedule>(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
      index: true,
    },
    collectionId: {
      type: String,
      required: true,
      ref: 'Collection',
    },
    environmentId: {
      type: String,
      ref: 'Environment',
    },
    name: {
      type: String,
      required: true,
    },
    cronExpression: {
      type: String,
      required: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    lastRun: Date,
    nextRun: Date,
    notifications: {
      email: Boolean,
      slack: String,
      webhook: String,
    },
  },
  {
    timestamps: true,
  }
);

ScheduleSchema.index({ enabled: 1, nextRun: 1 });

export default mongoose.model<ISchedule>('Schedule', ScheduleSchema);

