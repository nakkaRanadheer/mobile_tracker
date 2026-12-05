import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { verifyOtp } from '@/lib/services/phoneVerify.service';
import { handleApiError, successResponse } from '@/lib/utils/response';

export async function POST(req: NextRequest): Promise<NextResponse> {
    try {
        const session = await requireAuth(req);
        const body = await req.json();
        const { phone, code } = body ?? {};

        if (!phone || !code) {
            return NextResponse.json(
                { success: false, message: 'phone and code are required' },
                { status: 400 }
            );
        }

        const result = await verifyOtp(session.userId, phone, code);
        return successResponse(result, 'Phone number verified successfully');
    } catch (err) {
        return handleApiError(err);
    }
}
