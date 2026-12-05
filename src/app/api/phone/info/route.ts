/**
 * GET /api/phone/info?number=9876543210
 *
 * Returns carrier, telecom circle, and validity for an Indian mobile number.
 * Completely offline — no external API key required.
 * Uses TRAI number series data.
 */
import { NextRequest, NextResponse } from 'next/server';
import { lookupIndianNumber } from '@/lib/utils/indianTelecom';
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest): Promise<NextResponse> {
    try {
        const number = req.nextUrl.searchParams.get('number')?.trim() ?? '';
        if (!number) {
            return errorResponse('number query param required', 'VALIDATION_ERROR', 400);
        }
        const info = lookupIndianNumber(number);
        return successResponse(info, 'Phone info retrieved');
    } catch (err) {
        return handleApiError(err);
    }
}
