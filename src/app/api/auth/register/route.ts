import { NextRequest } from 'next/server';
import { registerSchema } from '@/lib/validations/auth.schema';
import { registerUser } from '@/lib/services/auth.service';
import { successResponse, handleApiError } from '@/lib/utils/response';
import { registerRateLimit } from '@/lib/middleware/rateLimit.middleware';

export async function POST(request: NextRequest) {
    try {
        const ip = request.headers.get('x-forwarded-for') ?? 'unknown';
        registerRateLimit(ip);

        const body = await request.json();
        const input = registerSchema.parse(body);
        const { user, token } = await registerUser(input);

        const response = successResponse(
            { id: user._id, name: user.name, email: user.email },
            'Account created successfully',
            201
        );

        response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24, // 24h
            path: '/',
        });

        return response;
    } catch (error) {
        return handleApiError(error);
    }
}
