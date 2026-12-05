export type ApiSuccessResponse<T = unknown> = {
    success: true;
    message: string;
    data: T;
    meta: null | {
        total?: number;
        page?: number;
        limit?: number;
    };
};

export type ApiErrorResponse = {
    success: false;
    message: string;
    error: {
        code: string;
        details?: Array<{ field?: string; message: string }>;
    };
};

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

export class AppError extends Error {
    constructor(
        public readonly statusCode: number,
        public readonly code: string,
        message: string,
        public readonly details?: Array<{ field?: string; message: string }>
    ) {
        super(message);
        this.name = 'AppError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export class BadRequestError extends AppError {
    constructor(message = 'Bad request', details?: Array<{ field?: string; message: string }>) {
        super(400, 'BAD_REQUEST', message, details);
        this.name = 'BadRequestError';
    }
}

export class ValidationError extends AppError {
    constructor(details: Array<{ field?: string; message: string }>, message = 'Validation failed') {
        super(400, 'VALIDATION_ERROR', message, details);
        this.name = 'ValidationError';
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'Authentication required') {
        super(401, 'UNAUTHORIZED', message);
        this.name = 'UnauthorizedError';
    }
}

export class ForbiddenError extends AppError {
    constructor(message = 'Access denied') {
        super(403, 'FORBIDDEN', message);
        this.name = 'ForbiddenError';
    }
}

export class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(404, 'NOT_FOUND', `${resource} not found`);
        this.name = 'NotFoundError';
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, 'CONFLICT', message);
        this.name = 'ConflictError';
    }
}

export class RateLimitError extends AppError {
    constructor(message = 'Too many requests. Please try again later.') {
        super(429, 'RATE_LIMITED', message);
        this.name = 'RateLimitError';
    }
}

export class ServiceUnavailableError extends AppError {
    constructor(message = 'Service temporarily unavailable. Please try again.') {
        super(503, 'SERVICE_UNAVAILABLE', message);
        this.name = 'ServiceUnavailableError';
    }
}
