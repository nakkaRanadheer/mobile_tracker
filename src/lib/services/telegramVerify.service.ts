/**
 * Free-for-lifetime phone number verification via Telegram Bot API.
 *
 * Flow:
 *  1. Logged-in user requests a verification link (`startTelegramVerification`).
 *  2. User opens `https://t.me/<BOT_USERNAME>?start=<token>` in Telegram.
 *  3. Bot replies with a one-tap "Share My Phone Number" (`request_contact: true`) button.
 *  4. Telegram sends the user's verified phone number to `/api/phone/telegram/webhook`.
 *  5. User account is marked `phoneVerified: true` with zero SMS costs.
 */

import crypto from 'crypto';
import { connectDB } from '@/lib/db/mongoose';
import { PhoneVerificationModel } from '@/lib/models/PhoneVerification';
import { updateUser } from '@/lib/repositories/user.repository';
import { normalisePhone } from '@/lib/utils/phone';
import { logger } from '@/lib/utils/logger';

const TELEGRAM_TTL_MS = 10 * 60 * 1000;

function getTelegramConfig() {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? '';
    const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '') ?? '';
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? '';
    return {
        botToken,
        botUsername,
        webhookSecret,
        configured: Boolean(botToken && botUsername),
    };
}

async function sendTelegramMessage(
    botToken: string,
    chatId: number,
    text: string,
    replyMarkup?: Record<string, unknown>
): Promise<void> {
    try {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text,
                ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
            }),
            signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) {
            const body = await res.text().catch(() => '');
            logger.error('Telegram sendMessage failed', { status: res.status, body });
        }
    } catch (error) {
        logger.error('Telegram sendMessage request error', error);
    }
}

export async function startTelegramVerification(
    userId: string,
    rawPhone?: string
): Promise<{
    configured: boolean;
    token: string;
    botUsername: string;
    botUrl: string;
    expiresAt: string;
}> {
    const { botUsername, configured } = getTelegramConfig();
    if (!configured) {
        return {
            configured: false,
            token: '',
            botUsername: '',
            botUrl: '',
            expiresAt: new Date(Date.now() + TELEGRAM_TTL_MS).toISOString(),
        };
    }

    const token = crypto.randomBytes(16).toString('hex');
    const phone = rawPhone?.trim() ? normalisePhone(rawPhone.trim()) : null;
    const expiresAt = new Date(Date.now() + TELEGRAM_TTL_MS);

    await connectDB();
    await PhoneVerificationModel.deleteMany({ userId, type: 'telegram' });
    await PhoneVerificationModel.create({
        userId,
        type: 'telegram',
        phone,
        token,
        status: 'pending',
        expiresAt,
    });

    return {
        configured: true,
        token,
        botUsername,
        botUrl: `https://t.me/${botUsername}?start=${token}`,
        expiresAt: expiresAt.toISOString(),
    };
}

export async function getTelegramVerificationStatus(
    userId: string,
    token: string
): Promise<{ status: 'pending' | 'awaiting_contact' | 'verified' | 'expired'; phone: string | null }> {
    await connectDB();
    const record = await PhoneVerificationModel.findOne({ userId, type: 'telegram', token });
    if (!record || Date.now() > record.expiresAt.getTime()) {
        return { status: 'expired', phone: null };
    }
    return {
        status: record.status,
        phone: record.verifiedPhone ?? record.phone,
    };
}

export interface TelegramUpdate {
    message?: {
        chat?: { id: number };
        from?: { id: number };
        text?: string;
        contact?: {
            phone_number: string;
            user_id?: number;
        };
    };
}

export async function handleTelegramWebhook(update: TelegramUpdate): Promise<void> {
    const { botToken } = getTelegramConfig();
    if (!botToken || !update.message?.chat?.id) return;

    const chatId = update.message.chat.id;
    const fromId = update.message.from?.id;
    const text = update.message.text?.trim() ?? '';
    const contact = update.message.contact;

    await connectDB();

    // 1. User tapped Start link: /start <token>
    if (text.startsWith('/start')) {
        const token = text.split(/\s+/)[1]?.trim();
        if (!token) {
            await sendTelegramMessage(
                botToken,
                chatId,
                'Open the "Verify Free via Telegram" button inside MobileTracker Profile to get a verification link.'
            );
            return;
        }

        const record = await PhoneVerificationModel.findOne({ type: 'telegram', token });
        if (!record || Date.now() > record.expiresAt.getTime()) {
            await sendTelegramMessage(
                botToken,
                chatId,
                'This verification link has expired. Please request a fresh one inside MobileTracker.'
            );
            return;
        }

        record.telegramChatId = chatId;
        record.status = 'awaiting_contact';
        await record.save();

        await sendTelegramMessage(
            botToken,
            chatId,
            'Tap the button below to share your verified Telegram phone number with MobileTracker:',
            {
                keyboard: [[{ text: '📱 Share My Phone Number', request_contact: true }]],
                one_time_keyboard: true,
                resize_keyboard: true,
            }
        );
        return;
    }

    // 2. User shared their contact card
    if (contact?.phone_number) {
        const record = await PhoneVerificationModel.findOne({
            type: 'telegram',
            telegramChatId: chatId,
            status: 'awaiting_contact',
        }).sort({ createdAt: -1 });

        if (!record || Date.now() > record.expiresAt.getTime()) {
            await sendTelegramMessage(
                botToken,
                chatId,
                'No active verification session found. Please restart verification in MobileTracker.',
                { remove_keyboard: true }
            );
            return;
        }

        // Prevent spoofing by ensuring the contact belongs to the Telegram sender
        if (contact.user_id != null && fromId != null && contact.user_id !== fromId) {
            await sendTelegramMessage(
                botToken,
                chatId,
                'Please share your own phone number using the button provided (not a forwarded contact).'
            );
            return;
        }

        const raw = contact.phone_number.startsWith('+')
            ? contact.phone_number
            : `+${contact.phone_number}`;
        const normalised = normalisePhone(raw);

        await updateUser(String(record.userId), {
            phone: normalised,
            phoneVerified: true,
        });

        record.status = 'verified';
        record.verifiedPhone = normalised;
        await record.save();

        await sendTelegramMessage(
            botToken,
            chatId,
            `✅ Verified! Your number ${normalised} is now linked to MobileTracker. You can return to the browser.`,
            { remove_keyboard: true }
        );
    }
}
