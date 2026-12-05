import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { successResponse, handleApiError } from '@/lib/utils/response';

export async function POST(request: NextRequest) {
    try {
        requireAuth(request);
        const response = successResponse(null, 'Logged out successfully');
        response.cookies.set('auth_token', '', { maxAge: 0, path: '/' });
        return response;
    } catch (error) {
        return handleApiError(error);
    }
}
