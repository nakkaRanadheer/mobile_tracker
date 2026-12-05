import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '@/lib/types/api.types';
import { logger } from './logger';

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '24h';

function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
        logger.error('JWT_SECRET environment variable is missing');
        throw new Error('Server authentication configuration is missing');
    }
    return secret;
}

export interface JwtPayload {
    userId: string;
    email: string;
    iat?: number;
    exp?: number;
}

export function signToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);
}

export function verifyToken(token: string): JwtPayload {
    const secret = getJwtSecret();
    try {
        return jwt.verify(token, secret) as JwtPayload;
    } catch {
        throw new UnauthorizedError('Invalid or expired token');
    }
}
