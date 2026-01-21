/**
 * API Route Security Wrapper
 * 
 * This utility provides a consistent way to apply security measures to API routes:
 * - Rate limiting
 * - Authentication checks
 * - Input validation
 * - Error handling
 * 
 * Usage:
 * ```typescript
 * import { withApiSecurity } from '@/lib/api-security';
 * 
 * export const GET = withApiSecurity(
 *   async (request, { session }) => {
 *     // Your route logic here
 *     return NextResponse.json({ data: 'success' });
 *   },
 *   {
 *     requireAuth: true,
 *     requireAdmin: false,
 *     rateLimitTier: 'authenticated',
 *   }
 * );
 * ```
 */

import { NextRequest, NextResponse } from 'next/server';
import { getUserSession } from '@/lib/supabase-server';
import { rateLimit, getClientIdentifier, type RateLimitTier } from '@/lib/rate-limit';
import { UserSession } from '@/types';

export interface ApiSecurityOptions {
    /** Require authentication (default: true) */
    requireAuth?: boolean;
    /** Require admin role (default: false) */
    requireAdmin?: boolean;
    /** Require manager role (default: false) */
    requireManager?: boolean;
    /** Rate limit tier to apply (default: 'authenticated') */
    rateLimitTier?: RateLimitTier;
    /** Skip rate limiting (default: false) */
    skipRateLimit?: boolean;
}

export interface ApiContext {
    /** User session if authenticated */
    session: UserSession | null;
    /** Client identifier for rate limiting */
    clientId: string;
}

export type ApiHandler = (
    request: NextRequest,
    context: ApiContext
) => Promise<NextResponse> | NextResponse;

/**
 * Wraps an API route handler with security measures
 */
export function withApiSecurity(
    handler: ApiHandler,
    options: ApiSecurityOptions = {}
): (request: NextRequest) => Promise<NextResponse> {
    const {
        requireAuth = true,
        requireAdmin = false,
        requireManager = false,
        rateLimitTier = 'authenticated',
        skipRateLimit = false,
    } = options;

    return async (request: NextRequest): Promise<NextResponse> => {
        try {
            // 1. Get client identifier for rate limiting
            const clientId = getClientIdentifier(request);

            // 2. Apply rate limiting (unless skipped)
            if (!skipRateLimit) {
                const rateLimitResponse = await rateLimit(clientId, rateLimitTier);
                if (rateLimitResponse) {
                    return rateLimitResponse; // 429 Too Many Requests
                }
            }

            // 3. Check authentication if required
            let session: UserSession | null = null;
            if (requireAuth || requireAdmin || requireManager) {
                session = await getUserSession();

                if (!session) {
                    return NextResponse.json(
                        { error: 'Unauthorized', message: 'Authentication required' },
                        { status: 401 }
                    );
                }

                // 4. Check admin role if required
                if (requireAdmin && session.user.role !== 'admin') {
                    return NextResponse.json(
                        { error: 'Forbidden', message: 'Admin access required' },
                        { status: 403 }
                    );
                }

                // 5. Check manager role if required
                if (requireManager && !session.user.is_manager && session.user.role !== 'admin') {
                    return NextResponse.json(
                        { error: 'Forbidden', message: 'Manager access required' },
                        { status: 403 }
                    );
                }
            }

            // 6. Call the actual handler
            const response = await handler(request, { session, clientId });

            // 7. Add security headers to response
            response.headers.set('X-Content-Type-Options', 'nosniff');
            response.headers.set('X-Frame-Options', 'DENY');

            return response;

        } catch (error) {
            // SECURITY: Don't expose internal error details in production
            if (process.env.NODE_ENV === 'development') {
                console.error('API Error:', error);
                return NextResponse.json(
                    {
                        error: 'Internal Server Error',
                        message: error instanceof Error ? error.message : 'Unknown error',
                        stack: error instanceof Error ? error.stack : undefined,
                    },
                    { status: 500 }
                );
            } else {
                // Production: Log error but return generic message
                console.error('API Error:', {
                    timestamp: new Date().toISOString(),
                    path: request.url,
                    method: request.method,
                    // Do NOT log error message or stack in production
                });

                return NextResponse.json(
                    {
                        error: 'Internal Server Error',
                        message: 'An unexpected error occurred. Please try again later.',
                    },
                    { status: 500 }
                );
            }
        }
    };
}

/**
 * Example usage in an API route:
 * 
 * // Public endpoint with rate limiting
 * export const GET = withApiSecurity(
 *   async (request, { session }) => {
 *     return NextResponse.json({ message: 'Public data' });
 *   },
 *   { requireAuth: false, rateLimitTier: 'public' }
 * );
 * 
 * // Authenticated endpoint
 * export const POST = withApiSecurity(
 *   async (request, { session }) => {
 *     const userId = session!.user.id;
 *     // Your logic here
 *     return NextResponse.json({ success: true });
 *   },
 *   { requireAuth: true }
 * );
 * 
 * // Admin-only endpoint
 * export const DELETE = withApiSecurity(
 *   async (request, { session }) => {
 *     // Your admin logic here
 *     return NextResponse.json({ success: true });
 *   },
 *   { requireAuth: true, requireAdmin: true, rateLimitTier: 'admin' }
 * );
 */
