import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { verifyOtp } from '@/lib/services/phoneVerify.service';
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/response';

export async function POST(req: NextRequest): Promise<NextResponse> {
    try {
        const session = requireAuth(req);
        const body = await req.json();
        const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
        const code = typeof body?.code === 'string' ? body.code.trim() : '';

        if (!phone || !code) {
            return errorResponse('phone and code are required', 'VALIDATION_ERROR', 400);
        }

        const result = await verifyOtp(session.userId, phone, code);
        return successResponse(result, 'Phone number verified successfully');
    } catch (err) {
        return handleApiError(err);
    }
}
