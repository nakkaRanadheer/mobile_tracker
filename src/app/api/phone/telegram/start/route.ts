import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { startTelegramVerification } from '@/lib/services/telegramVerify.service';
import { handleApiError, successResponse } from '@/lib/utils/response';

export async function POST(req: NextRequest) {
    try {
        const session = await requireAuth(req);
        const body = (await req.json().catch(() => ({}))) as { phone?: string };
        const result = await startTelegramVerification(session.userId, body.phone);
        return successResponse(result, 'Telegram verification initialized');
    } catch (err) {
        return handleApiError(err);
    }
}
