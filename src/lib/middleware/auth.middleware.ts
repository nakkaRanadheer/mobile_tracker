import { NextRequest } from 'next/server';
import { verifyToken, JwtPayload } from '@/lib/utils/token';
import { UnauthorizedError } from '@/lib/types/api.types';

export function requireAuth(request: NextRequest): JwtPayload {
    const token = request.cookies.get('auth_token')?.value;
    if (!token) throw new UnauthorizedError('Authentication required');
    return verifyToken(token);
}
