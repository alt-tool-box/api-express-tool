import mongoose, { Schema } from 'mongoose';

export interface IAuditLog extends mongoose.Document {
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  details: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'create',
        'read',
        'update',
        'delete',
        'execute',
        'share',
        'login',
        'logout',
        'export',
        'import',
      ],
    },
    resource: {
      type: String,
      required: true,
      enum: ['user', 'collection', 'request', 'environment', 'secret', 'execution'],
    },
    resourceId: {
      type: String,
      required: true,
    },
    details: Schema.Types.Mixed,
    ipAddress: String,
    userAgent: String,
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

AuditLogSchema.index({ userId: 1, createdAt: -1 });
AuditLogSchema.index({ resource: 1, resourceId: 1 });

export default mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);

