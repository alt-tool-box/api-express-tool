import mongoose, { Schema } from 'mongoose';

export interface ISharedWorkspace extends mongoose.Document {
  _id: string;
  workspaceId: string;
  sharedBy: string;
  sharedWith: string;
  permission: 'view' | 'edit' | 'manage';
  createdAt: Date;
}

const SharedWorkspaceSchema = new Schema<ISharedWorkspace>(
  {
    workspaceId: {
      type: String,
      required: true,
      ref: 'Workspace',
      index: true,
    },
    sharedBy: {
      type: String,
      required: true,
      ref: 'User',
    },
    sharedWith: {
      type: String,
      required: true,
      ref: 'User',
      index: true,
    },
    permission: {
      type: String,
      enum: ['view', 'edit', 'manage'],
      default: 'view',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

SharedWorkspaceSchema.index({ workspaceId: 1, sharedWith: 1 }, { unique: true });

export default mongoose.model<ISharedWorkspace>('SharedWorkspace', SharedWorkspaceSchema);

