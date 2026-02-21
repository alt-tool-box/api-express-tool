import mongoose, { Schema } from 'mongoose';

export interface IWorkspace extends mongoose.Document {
  _id: string;
  name: string;
  description?: string;
  ownerId: string;
  type: 'personal' | 'team';
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<IWorkspace>(
  {
    name: {
      type: String,
      required: [true, 'Workspace name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    ownerId: {
      type: String,
      required: true,
      ref: 'User',
      index: true,
    },
    type: {
      type: String,
      enum: ['personal', 'team'],
      default: 'personal',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IWorkspace>('Workspace', WorkspaceSchema);

