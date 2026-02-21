import mongoose, { Schema } from 'mongoose';
import { ISharedCollection } from '../types';

const SharedCollectionSchema = new Schema<ISharedCollection>(
  {
    collectionId: {
      type: String,
      required: true,
      ref: 'Collection',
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

// Indexes for faster queries
SharedCollectionSchema.index({ collectionId: 1 });
SharedCollectionSchema.index({ sharedWith: 1 });
SharedCollectionSchema.index({ sharedBy: 1 });

// Unique constraint: can't share same collection with same user twice
SharedCollectionSchema.index(
  { collectionId: 1, sharedWith: 1 },
  { unique: true }
);

export default mongoose.model<ISharedCollection>('SharedCollection', SharedCollectionSchema);

