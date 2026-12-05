/**
 * GET /api/location/ip
 *
 * Returns approximate location from the caller's IP address.
 * Uses ip-api.com — completely free, no API key, 45 req/min.
 *
 * Response includes city, region, country, lat, lng, ISP, timezone.
 */
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { logger } from '@/lib/utils/logger';

const EXTERNAL_TIMEOUT_MS = 8000;

export interface IpLocationResult {
    ip: string;
    city: string;
    region: string;
    country: string;
    countryCode: string;
    lat: number;
    lng: number;
    isp: string;
    timezone: string;
    org: string;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
    // Get caller's real IP (works behind proxies / Vercel)
    const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        req.headers.get('x-real-ip') ??
        '8.8.8.8'; // fallback to Google DNS for testing

    try {
        // ip-api.com: free, no key, 45 req/min
        const res = await fetch(
            `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,country,countryCode,region,regionName,city,lat,lon,isp,org,timezone,query`,
            {
                next: { revalidate: 60 }, // cache 60s
                signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
            }
        );
        if (!res.ok) {
            return errorResponse(`IP lookup HTTP ${res.status}`, 'SERVICE_UNAVAILABLE', 503);
        }
        const data = (await res.json()) as {
            status: string;
            message?: string;
            country: string;
            countryCode: string;
            region: string;
            regionName: string;
            city: string;
            lat: number;
            lon: number;
            isp: string;
            org: string;
            timezone: string;
            query: string;
        };

        if (data.status !== 'success' || typeof data.lat !== 'number' || typeof data.lon !== 'number') {
            return errorResponse(data.message ?? 'IP lookup failed', 'SERVICE_UNAVAILABLE', 503);
        }

        const result: IpLocationResult = {
            ip: data.query,
            city: data.city,
            region: data.regionName,
            country: data.country,
            countryCode: data.countryCode,
            lat: data.lat,
            lng: data.lon,
            isp: data.isp,
            timezone: data.timezone,
            org: data.org,
        };

        return successResponse(result, 'IP location retrieved');
    } catch (err) {
        logger.error('IP location lookup failed', err);
        return errorResponse('IP geolocation service unavailable', 'SERVICE_UNAVAILABLE', 503);
    }
}
