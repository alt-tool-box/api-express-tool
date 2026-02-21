import mongoose, { Schema } from 'mongoose';
import { IEnvironment, IVariable } from '../types';

const VariableSchema = new Schema<IVariable>(
  {
    key: {
      type: String,
      required: true,
    },
    value: {
      type: String,
      required: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    type: {
      type: String,
      enum: ['default', 'secret'],
      default: 'default',
    },
  },
  { _id: false }
);

const EnvironmentSchema = new Schema<IEnvironment>(
  {
    name: {
      type: String,
      required: [true, 'Environment name is required'],
      trim: true,
    },
    userId: {
      type: String,
      required: true,
      ref: 'User',
    },
    variables: [VariableSchema],
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
EnvironmentSchema.index({ userId: 1 });

// Unique compound index: user can't have duplicate environment names
EnvironmentSchema.index({ userId: 1, name: 1 }, { unique: true });

export default mongoose.model<IEnvironment>('Environment', EnvironmentSchema);

