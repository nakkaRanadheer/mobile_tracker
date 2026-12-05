import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/utils/token';
import { findUserByEmail, createUser } from '@/lib/repositories/user.repository';
import { ConflictError, UnauthorizedError } from '@/lib/types/api.types';
import { RegisterInput, LoginInput } from '@/lib/validations/auth.schema';
import { PublicUser } from '@/lib/types/auth.types';

function toPublicUser(user: {
    _id: unknown;
    name: string;
    email: string;
    phone: string | null;
    phoneVerified: boolean;
    role: string;
    createdAt: Date;
    updatedAt: Date;
}): PublicUser {
    return {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        phone: user.phone,
        phoneVerified: user.phoneVerified,
        role: user.role as 'user' | 'admin',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}

export async function registerUser(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
    const existing = await findUserByEmail(input.email);
    if (existing) throw new ConflictError('An account with this email already exists');

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await createUser({ name: input.name, email: input.email, passwordHash });

    const token = signToken({ userId: String(user._id), email: user.email });
    return { user: toPublicUser(user), token };
}

export async function loginUser(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
    const user = await findUserByEmail(input.email);
    if (!user) throw new UnauthorizedError('Invalid email or password');

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) throw new UnauthorizedError('Invalid email or password');

    const token = signToken({ userId: String(user._id), email: user.email });
    return { user: toPublicUser(user), token };
}
