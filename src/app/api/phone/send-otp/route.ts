import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { sendOtp } from '@/lib/services/phoneVerify.service';
import { handleApiError, successResponse } from '@/lib/utils/response';

export async function POST(req: NextRequest): Promise<NextResponse> {
    try {
        const session = await requireAuth(req);
        const body = await req.json();
        const phone: string = body?.phone;

        if (!phone) {
            return NextResponse.json(
                { success: false, message: 'phone is required' },
                { status: 400 }
            );
        }

        const result = await sendOtp(session.userId, phone);
        // result.devCode is only present in NODE_ENV=development
        return successResponse(result, 'OTP sent successfully');
    } catch (err) {
        return handleApiError(err);
    }
}
