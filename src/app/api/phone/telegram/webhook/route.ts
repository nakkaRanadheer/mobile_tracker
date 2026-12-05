import { NextRequest, NextResponse } from 'next/server';
import { handleTelegramWebhook, TelegramUpdate } from '@/lib/services/telegramVerify.service';
import { logger } from '@/lib/utils/logger';

export async function POST(req: NextRequest): Promise<NextResponse> {
    const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
    if (expectedSecret) {
        const received = req.headers.get('x-telegram-bot-api-secret-token') ?? '';
        if (received !== expectedSecret) {
            return NextResponse.json({ ok: false }, { status: 401 });
        }
    }

    try {
        const update = (await req.json().catch(() => null)) as TelegramUpdate | null;
        if (update) {
            await handleTelegramWebhook(update);
        }
        return NextResponse.json({ ok: true });
    } catch (err) {
        logger.error('Telegram webhook processing failed', err);
        return NextResponse.json({ ok: true });
    }
}
