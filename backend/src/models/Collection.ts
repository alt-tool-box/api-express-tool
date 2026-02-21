import mongoose, { Schema } from 'mongoose';
import { ICollection, IFolder } from '../types';

const FolderSchema = new Schema<IFolder>(
  {
    id: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    parentId: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const CollectionSchema = new Schema<ICollection>(
  {
    name: {
      type: String,
      required: [true, 'Collection name is required'],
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
    },
    workspaceId: {
      type: String,
      ref: 'Workspace',
      index: true,
    },
    folders: [FolderSchema],
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
CollectionSchema.index({ ownerId: 1 });
CollectionSchema.index({ workspaceId: 1 });

export default mongoose.model<ICollection>('Collection', CollectionSchema);

