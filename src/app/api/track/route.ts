/**
 * GET /api/track?phone=+919876543210
 *
 * Returns the latest location of the consented device belonging to the
 * account registered with that phone number.
 *
 * Requires: authenticated session (HttpOnly cookie).
 * Privacy:  only phoneVerified=true accounts and consentGranted devices are exposed.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { trackByPhone } from '@/lib/services/phoneTrack.service';
import { handleApiError, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest): Promise<NextResponse> {
    try {
        await requireAuth(req);

        const phone = req.nextUrl.searchParams.get('phone')?.trim();
        if (!phone) {
            return NextResponse.json(
                { success: false, message: 'phone query parameter is required' },
                { status: 400 }
            );
        }

        const result = await trackByPhone(phone);
        return successResponse(result, 'Location retrieved');
    } catch (err) {
        return handleApiError(err);
    }
}
