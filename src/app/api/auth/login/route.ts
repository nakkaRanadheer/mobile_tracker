import { NextRequest } from 'next/server';
import { loginSchema } from '@/lib/validations/auth.schema';
import { loginUser } from '@/lib/services/auth.service';
import { successResponse, handleApiError } from '@/lib/utils/response';
import { loginRateLimit } from '@/lib/middleware/rateLimit.middleware';

export async function POST(request: NextRequest) {
    try {
        const ip = request.headers.get('x-forwarded-for') ?? 'unknown';
        loginRateLimit(ip);

        const body = await request.json();
        const input = loginSchema.parse(body);
        const { user, token } = await loginUser(input);

        const response = successResponse(
            { id: user._id, name: user.name, email: user.email },
            'Login successful'
        );

        response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24,
            path: '/',
        });

        return response;
    } catch (error) {
        return handleApiError(error);
    }
}
