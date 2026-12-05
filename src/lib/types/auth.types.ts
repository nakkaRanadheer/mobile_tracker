export interface IUser {
    _id: string;
    name: string;
    email: string;
    phone: string | null;
    phoneVerified: boolean;
    role: 'user' | 'admin';
    createdAt: Date;
    updatedAt: Date;
}

// PublicUser does NOT include passwordHash
export type PublicUser = IUser;
