/**
 * GET /api/phone/info?number=9876543210
 *
 * Returns carrier, telecom circle, and validity for an Indian mobile number.
 * Completely offline — no external API key required.
 * Uses TRAI number series data.
 */
import { NextRequest, NextResponse } from 'next/server';
import { lookupIndianNumber } from '@/lib/utils/indianTelecom';

export async function GET(req: NextRequest): Promise<NextResponse> {
    const number = req.nextUrl.searchParams.get('number')?.trim() ?? '';
    if (!number) {
        return NextResponse.json({ success: false, message: 'number query param required' }, { status: 400 });
    }
    const info = lookupIndianNumber(number);
    return NextResponse.json({ success: true, data: info });
}
