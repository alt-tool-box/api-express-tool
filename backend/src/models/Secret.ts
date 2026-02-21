import mongoose, { Schema } from 'mongoose';
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.SECRET_ENCRYPTION_KEY || 'your-32-character-secret-key!!!';
const ALGORITHM = 'aes-256-cbc';

export interface ISecret extends mongoose.Document {
  userId: string;
  environmentId?: string;
  collectionId?: string;
  scope: 'global' | 'environment' | 'collection';
  key: string;
  value: string;
  isSecret: boolean;
  createdAt: Date;
  updatedAt: Date;
  encrypt(value: string): string;
  decrypt(encrypted: string): string;
}

const SecretSchema = new Schema<ISecret>(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
      index: true,
    },
    environmentId: {
      type: String,
      ref: 'Environment',
    },
    collectionId: {
      type: String,
      ref: 'Collection',
    },
    scope: {
      type: String,
      enum: ['global', 'environment', 'collection'],
      required: true,
    },
    key: {
      type: String,
      required: true,
    },
    value: {
      type: String,
      required: true,
    },
    isSecret: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Encrypt before saving
SecretSchema.pre('save', function () {
  if (this.isModified('value') && this.isSecret) {
    this.value = encrypt(this.value);
  }
});

// Helper functions
function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(
    ALGORITHM,
    Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)),
    iv
  );
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text: string): string {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedText = parts[1];
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)),
    iv
  );
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

SecretSchema.methods.decrypt = function (): string {
  if (this.isSecret) {
    return decrypt(this.value);
  }
  return this.value;
};

SecretSchema.index({ userId: 1, scope: 1 });
SecretSchema.index({ environmentId: 1 });
SecretSchema.index({ collectionId: 1 });

export default mongoose.model<ISecret>('Secret', SecretSchema);

