import mongoose, { Schema, Model, Document } from 'mongoose';

export interface UserDocument extends Document {
    name: string;
    email: string;
    passwordHash: string;
    phone: string | null;
    phoneVerified: boolean;
    role: 'user' | 'admin';
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        passwordHash: { type: String, required: true },
        phone: { type: String, default: null },
        phoneVerified: { type: Boolean, default: false },
        role: { type: String, enum: ['user', 'admin'], default: 'user' },
    },
    { timestamps: true }
);

userSchema.index({ phone: 1 });

export const UserModel: Model<UserDocument> =
    mongoose.models.User ?? mongoose.model<UserDocument>('User', userSchema);
