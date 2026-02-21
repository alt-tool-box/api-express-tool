import mongoose, { Schema } from 'mongoose';

export interface IRequestVersion extends mongoose.Document {
  requestId: string;
  version: number;
  name: string;
  method: string;
  url: string;
  headers: any[];
  params: any[];
  body: any;
  auth: any;
  createdBy: string;
  createdAt: Date;
  changes: string;
}

const RequestVersionSchema = new Schema<IRequestVersion>(
  {
    requestId: {
      type: String,
      required: true,
      ref: 'Request',
      index: true,
    },
    version: {
      type: Number,
      required: true,
    },
    name: String,
    method: String,
    url: String,
    headers: [Schema.Types.Mixed],
    params: [Schema.Types.Mixed],
    body: Schema.Types.Mixed,
    auth: Schema.Types.Mixed,
    createdBy: {
      type: String,
      required: true,
      ref: 'User',
    },
    changes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

RequestVersionSchema.index({ requestId: 1, version: 1 }, { unique: true });

export default mongoose.model<IRequestVersion>('RequestVersion', RequestVersionSchema);

