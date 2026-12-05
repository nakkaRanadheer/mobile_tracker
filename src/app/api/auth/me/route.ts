import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { findUserById } from '@/lib/repositories/user.repository';
import { successResponse, handleApiError, errorResponse } from '@/lib/utils/response';

export async function GET(request: NextRequest) {
    try {
        const session = requireAuth(request);
        const user = await findUserById(session.userId);
        if (!user) return errorResponse('User not found', 'NOT_FOUND', 404);

        return successResponse({
            id: String(user._id),
            name: user.name,
            email: user.email,
            phone: user.phone,
            phoneVerified: user.phoneVerified,
            role: user.role,
        });
    } catch (error) {
        return handleApiError(error);
    }
}
