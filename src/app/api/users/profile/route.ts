import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { findUserById, updateUser } from '@/lib/repositories/user.repository';
import { successResponse, handleApiError, errorResponse } from '@/lib/utils/response';
import { isValidE164, isValidIndianNumber, normalisePhone } from '@/lib/utils/phone';
import { z } from 'zod';

const updateProfileSchema = z.object({
    name: z.string().min(2).max(80).optional(),
    phone: z.string().min(7).max(20).optional(),
});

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
            createdAt: user.createdAt,
        });
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const session = requireAuth(request);
        const existing = await findUserById(session.userId);
        if (!existing) return errorResponse('User not found', 'NOT_FOUND', 404);

        const body = await request.json();
        const input = updateProfileSchema.parse(body);

        const updates: { name?: string; phone?: string; phoneVerified?: boolean } = {};
        if (input.name !== undefined) {
            updates.name = input.name.trim();
        }
        if (input.phone !== undefined) {
            const normalised = normalisePhone(input.phone);
            if (!isValidIndianNumber(normalised) && !isValidE164(normalised)) {
                return errorResponse('Invalid phone number format', 'VALIDATION_ERROR', 400);
            }
            updates.phone = normalised;
            if (normalised !== existing.phone) {
                // Changing phone number invalidates prior phone verification
                updates.phoneVerified = false;
            }
        }

        const user = await updateUser(session.userId, updates);
        if (!user) return errorResponse('User not found', 'NOT_FOUND', 404);

        return successResponse({
            id: String(user._id),
            name: user.name,
            email: user.email,
            phone: user.phone,
            phoneVerified: user.phoneVerified,
        });
    } catch (error) {
        return handleApiError(error);
    }
}
