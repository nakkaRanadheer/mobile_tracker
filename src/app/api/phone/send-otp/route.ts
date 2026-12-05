import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { sendOtp } from '@/lib/services/phoneVerify.service';
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/response';

export async function POST(req: NextRequest): Promise<NextResponse> {
    try {
        const session = requireAuth(req);
        const body = await req.json();
        const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';

        if (!phone) {
            return errorResponse('phone is required', 'VALIDATION_ERROR', 400);
        }

        const result = await sendOtp(session.userId, phone);
        // result.devCode is only present in NODE_ENV=development
        return successResponse(result, 'OTP sent successfully');
    } catch (err) {
        return handleApiError(err);
    }
}
