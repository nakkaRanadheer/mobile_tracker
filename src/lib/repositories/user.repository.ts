import mongoose from 'mongoose';
import { UserModel, UserDocument } from '@/lib/models/User';
import { connectDB } from '@/lib/db/mongoose';
import { normalisePhone } from '@/lib/utils/phone';

export async function findUserByEmail(email: string): Promise<UserDocument | null> {
    await connectDB();
    return UserModel.findOne({ email: email.toLowerCase() });
}

export async function findUserById(id: string): Promise<UserDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    await connectDB();
    return UserModel.findById(id);
}

/** Find a user by their verified phone number (E.164 format) */
export async function findUserByPhone(phone: string): Promise<UserDocument | null> {
    await connectDB();
    const normalised = normalisePhone(phone);
    return UserModel.findOne({ phone: normalised, phoneVerified: true });
}

export async function createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
}): Promise<UserDocument> {
    await connectDB();
    const user = new UserModel(data);
    return user.save();
}

export async function updateUser(
    id: string,
    data: Partial<Pick<UserDocument, 'name' | 'phone' | 'phoneVerified'>>
): Promise<UserDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    await connectDB();
    return UserModel.findByIdAndUpdate(id, { $set: data }, { new: true });
}
