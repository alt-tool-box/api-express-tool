import mongoose, { Schema } from 'mongoose';
import { IRequest, IHeader, IParam, IRequestBody, IAuth } from '../types';

const HeaderSchema = new Schema<IHeader>(
  {
    key: { type: String, required: true },
    value: { type: String, default: '' },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const ParamSchema = new Schema<IParam>(
  {
    key: { type: String, required: true },
    value: { type: String, default: '' },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const RequestBodySchema = new Schema<IRequestBody>(
  {
    type: {
      type: String,
      enum: ['none', 'json', 'form-data', 'x-www-form-urlencoded', 'raw', 'binary', 'graphql'],
      default: 'none',
    },
    content: {
      type: Schema.Types.Mixed,
      default: '',
    },
  },
  { _id: false }
);

const AuthSchema = new Schema<IAuth>(
  {
    type: {
      type: String,
      enum: ['none', 'bearer', 'basic', 'api-key', 'oauth2', 'digest'],
      default: 'none',
    },
    credentials: {
      type: Map,
      of: String,
      default: {},
    },
  },
  { _id: false }
);

const RequestSchema = new Schema<IRequest>(
  {
    name: {
      type: String,
      required: [true, 'Request name is required'],
      trim: true,
    },
    collectionId: {
      type: String,
      required: true,
      ref: 'Collection',
    },
    folderId: {
      type: String,
      default: null,
    },
    method: {
      type: String,
      required: true,
      enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
      default: 'GET',
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
    },
    headers: [HeaderSchema],
    params: [ParamSchema],
    body: {
      type: RequestBodySchema,
      default: { type: 'none', content: '' },
    },
    auth: {
      type: AuthSchema,
      default: { type: 'none', credentials: {} },
    },
    preRequestScript: {
      type: String,
      default: '',
    },
    postRequestScript: {
      type: String,
      default: '',
    },
    tests: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
RequestSchema.index({ collectionId: 1 });
RequestSchema.index({ folderId: 1 });

export default mongoose.model<IRequest>('Request', RequestSchema);

