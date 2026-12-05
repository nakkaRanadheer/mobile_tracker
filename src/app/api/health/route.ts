import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import { logger } from '@/lib/utils/logger';

export async function GET() {
    try {
        await connectDB();
        return NextResponse.json({
            success: true,
            status: 'ok',
            db: 'connected',
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        logger.error('Health check database connection failed', error);
        return NextResponse.json(
            { success: false, status: 'error', db: 'disconnected', timestamp: new Date().toISOString() },
            { status: 503 }
        );
    }
}
