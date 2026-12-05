import mongoose, { Schema, Model, Document, Types } from 'mongoose';

export interface DeviceDocument extends Document {
    userId: Types.ObjectId;
    name: string;
    token: string;
    consentGranted: boolean;
    consentAt: Date | null;
    lastSeen: Date | null;
    isActive: boolean;
    platform: 'ios' | 'android' | 'web' | 'other';
    createdAt: Date;
    updatedAt: Date;
}

const deviceSchema = new Schema<DeviceDocument>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        name: { type: String, required: true, trim: true },
        token: { type: String, required: true, unique: true },
        consentGranted: { type: Boolean, default: false },
        consentAt: { type: Date, default: null },
        lastSeen: { type: Date, default: null },
        isActive: { type: Boolean, default: true },
        platform: { type: String, enum: ['ios', 'android', 'web', 'other'], default: 'other' },
    },
    { timestamps: true }
);

deviceSchema.index({ userId: 1 });

export const DeviceModel: Model<DeviceDocument> =
    mongoose.models.Device ?? mongoose.model<DeviceDocument>('Device', deviceSchema);
