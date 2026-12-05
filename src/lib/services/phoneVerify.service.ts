/**
 * Phone verification service (OTP flow, MongoDB-backed).
 *
 * Indian mobile number support:
 *  - Validates +91 + 10 digits starting with 6-9
 *  - Also accepts any valid E.164 for international users
 *
 * Dev mode: OTP printed to server console AND returned in response body
 *           so the UI can auto-fill it — no SMS gateway needed.
 *
 * Production (Free): Use Telegram Bot verification (/api/phone/telegram/*).
 * Production (SMS):  Swap sendOtp() for MSG91 / Fast2SMS / Twilio.
 */

import crypto from 'crypto';
import { connectDB } from '@/lib/db/mongoose';
import { PhoneVerificationModel } from '@/lib/models/PhoneVerification';
import { updateUser } from '@/lib/repositories/user.repository';
import { normalisePhone, isValidIndianNumber, isValidE164 } from '@/lib/utils/phone';
import { BadRequestError, ServiceUnavailableError } from '@/lib/types/api.types';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

export { normalisePhone };

/** Send a 6-digit OTP to the given phone number. */
export async function sendOtp(
    userId: string,
    rawPhone: string
): Promise<{ phone: string; devCode?: string; isIndian: boolean }> {
    const phone = normalisePhone(rawPhone);

    const indian = isValidIndianNumber(phone);
    if (!indian && !isValidE164(phone)) {
        throw new BadRequestError(
            'Invalid phone number. For Indian numbers enter 10 digits (e.g. 9876543210). For international use E.164 format (e.g. +14155551234).'
        );
    }

    const code = crypto.randomInt(100_000, 999_999).toString();

    await connectDB();
    await PhoneVerificationModel.deleteMany({ userId, type: 'otp', phone });
    await PhoneVerificationModel.create({
        userId,
        type: 'otp',
        phone,
        code,
        status: 'pending',
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    if (process.env.NODE_ENV === 'development') {
        console.log('\n╔══════════════════════════════════════════╗');
        console.log(`║  [DEV OTP]  🇮🇳 Phone : ${phone.padEnd(16)} ║`);
        console.log(`║                Code  : ${code}               ║`);
        console.log('╚══════════════════════════════════════════╝\n');

        return { phone, devCode: code, isIndian: indian };
    }

    throw new ServiceUnavailableError(
        'SMS gateway not configured. Use "Verify Free via Telegram" or configure MSG91 / Fast2SMS / Twilio.'
    );
}

/** Verify the OTP and mark the user's phone as verified. */
export async function verifyOtp(
    userId: string,
    rawPhone: string,
    code: string
): Promise<{ verified: boolean; phone: string }> {
    const phone = normalisePhone(rawPhone);
    await connectDB();

    const entry = await PhoneVerificationModel.findOne({ userId, type: 'otp', phone }).sort({
        createdAt: -1,
    });

    if (!entry) throw new BadRequestError('No OTP found for this number. Please request a new code.');
    if (Date.now() > entry.expiresAt.getTime()) {
        await PhoneVerificationModel.deleteOne({ _id: entry._id });
        throw new BadRequestError('OTP has expired (10 min limit). Please request a new code.');
    }
    if (entry.code !== code.trim()) throw new BadRequestError('Incorrect OTP. Please try again.');

    await PhoneVerificationModel.deleteOne({ _id: entry._id });
    await updateUser(userId, { phone, phoneVerified: true });
    return { verified: true, phone };
}
