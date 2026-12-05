import { NextResponse } from 'next/server';
import { AppError } from '@/lib/types/api.types';
import { ZodError, ZodIssue } from 'zod';
import { logger } from './logger';

export function successResponse<T>(
    data: T,
    message = 'Request completed successfully',
    status = 200,
    meta: { total?: number; page?: number; limit?: number } | null = null
) {
    return NextResponse.json(
        { success: true, message, data, meta },
        { status }
    );
}

export function errorResponse(
    message: string,
    code: string,
    status: number,
    details?: Array<{ field?: string; message: string }>
) {
    return NextResponse.json(
        { success: false, message, error: { code, details: details ?? [] } },
        { status }
    );
}

function isMongoError(error: unknown): error is { code?: number; name?: string; message?: string } {
    return typeof error === 'object' && error !== null;
}

export function handleApiError(error: unknown) {
    if (error instanceof AppError) {
        return errorResponse(error.message, error.code, error.statusCode, error.details);
    }

    if (error instanceof ZodError) {
        const details = (error.issues as ZodIssue[]).map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
        }));
        return errorResponse('Validation failed', 'VALIDATION_ERROR', 400, details);
    }

    if (error instanceof SyntaxError) {
        return errorResponse('Invalid JSON request body', 'INVALID_JSON', 400);
    }

    if (isMongoError(error)) {
        if (error.code === 11000) {
            return errorResponse('A record with this value already exists', 'CONFLICT', 409);
        }
        if (error.name === 'CastError') {
            return errorResponse('Invalid identifier format', 'INVALID_ID', 400);
        }
        if (
            error.name === 'MongoServerSelectionError' ||
            error.name === 'MongoNetworkError' ||
            error.name === 'MongooseServerSelectionError'
        ) {
            logger.error('Database connection error', error);
            return errorResponse(
                'Database temporarily unavailable. Please try again.',
                'SERVICE_UNAVAILABLE',
                503
            );
        }
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return errorResponse('Invalid or expired session', 'UNAUTHORIZED', 401);
        }
    }

    if (error instanceof Error) {
        return errorResponse(error.message, 'BAD_REQUEST', 400);
    }

    logger.error('Unhandled API error', error);
    return errorResponse('An unexpected error occurred', 'INTERNAL_ERROR', 500);
}
