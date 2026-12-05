import mongoose, { Schema, Model, Document, Types } from 'mongoose';

export interface PhoneVerificationDocument extends Document {
    userId: Types.ObjectId;
    type: 'otp' | 'telegram';
    phone: string | null;
    code: string | null;
    token: string | null;
    telegramChatId: number | null;
    verifiedPhone: string | null;
    status: 'pending' | 'awaiting_contact' | 'verified';
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const phoneVerificationSchema = new Schema<PhoneVerificationDocument>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        type: { type: String, enum: ['otp', 'telegram'], required: true },
        phone: { type: String, default: null },
        code: { type: String, default: null },
        token: { type: String, default: null, unique: true, sparse: true },
        telegramChatId: { type: Number, default: null },
        verifiedPhone: { type: String, default: null },
        status: { type: String, enum: ['pending', 'awaiting_contact', 'verified'], default: 'pending' },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

phoneVerificationSchema.index({ userId: 1, type: 1 });
phoneVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PhoneVerificationModel: Model<PhoneVerificationDocument> =
    mongoose.models.PhoneVerification ??
    mongoose.model<PhoneVerificationDocument>('PhoneVerification', phoneVerificationSchema);
