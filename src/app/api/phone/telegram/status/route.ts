import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { getTelegramVerificationStatus } from '@/lib/services/telegramVerify.service';
import { handleApiError, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest) {
    try {
        const session = await requireAuth(req);
        const token = req.nextUrl.searchParams.get('token')?.trim();
        if (!token) {
            return NextResponse.json({ success: false, message: 'token is required' }, { status: 400 });
        }
        const status = await getTelegramVerificationStatus(session.userId, token);
        return successResponse(status, 'Status retrieved');
    } catch (err) {
        return handleApiError(err);
    }
}
