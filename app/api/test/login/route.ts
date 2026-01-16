import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const dynamic = 'force-dynamic';

/**
 * DEVELOPMENT ONLY: Mock Login Route
 * 
 * This route allows bypassing Google OAuth during development to test
 * with different user accounts without going through the full auth flow.
 * 
 * ⚠️ SECURITY: Only works in development mode
 * ⚠️ This route is disabled in production
 * 
 * Usage:
 * POST /api/test/login
 * Body: { "employee_id": "EMP001" } or { "email": "user@monks.com" }
 */

export async function POST(request: Request) {
    // CRITICAL: Only allow in development
    if (process.env.NODE_ENV !== 'development') {
        return new NextResponse('Not available in production', { status: 403 });
    }

    try {
        const { employee_id, email } = await request.json();

        if (!employee_id && !email) {
            return NextResponse.json({
                error: 'Either employee_id or email is required',
                usage: {
                    employee_id: 'POST with { "employee_id": "EMP001" }',
                    email: 'POST with { "email": "user@monks.com" }'
                }
            }, { status: 400 });
        }

        // Create admin Supabase client
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false
                }
            }
        );

        // Find user by employee_id or email
        let query = supabase
            .from('user_profiles')
            .select('*');

        if (employee_id) {
            query = query.eq('employee_id', employee_id);
        } else {
            query = query.eq('email', email);
        }

        const { data: user, error: userError } = await query.single();

        if (userError || !user) {
            return NextResponse.json({
                error: 'User not found',
                searched_for: employee_id ? { employee_id } : { email },
                hint: 'Check your database for existing users'
            }, { status: 404 });
        }

        // Create a mock session token (just for development)
        // In a real scenario, you'd create a proper Supabase session
        // For now, we'll set cookies that the app expects
        const cookieStore = await cookies();

        // Create a mock session object
        const mockSession = {
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role
            },
            access_token: `mock_token_${user.id}`,
            expires_at: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
        };

        // Set session cookie
        cookieStore.set('mock-session', JSON.stringify(mockSession), {
            httpOnly: true,
            secure: false, // Development only
            sameSite: 'lax',
            maxAge: 60 * 60 * 24, // 24 hours
            path: '/'
        });

        console.log('🔓 MOCK LOGIN:', {
            user_id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            employee_id: user.employee_id
        });

        return NextResponse.json({
            success: true,
            message: 'Mock login successful',
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                employee_id: user.employee_id
            },
            note: 'This is a development-only mock session',
            next_step: 'Navigate to / to see the app as this user'
        });

    } catch (error) {
        console.error('Mock login error:', error);
        return NextResponse.json({
            error: 'Mock login failed',
            details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}

/**
 * GET: Show available users for testing
 */
export async function GET() {
    // CRITICAL: Only allow in development
    if (process.env.NODE_ENV !== 'development') {
        return new NextResponse('Not available in production', { status: 403 });
    }

    try {
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false
                }
            }
        );

        const { data: users, error } = await supabase
            .from('user_profiles')
            .select('id, email, name, role, employee_id')
            .order('role', { ascending: false })
            .limit(20);

        if (error) throw error;

        return NextResponse.json({
            message: 'Available test users',
            count: users?.length || 0,
            users: users?.map(u => ({
                employee_id: u.employee_id,
                email: u.email,
                name: u.name,
                role: u.role,
                login_command: `curl -X POST http://localhost:3000/api/test/login -H "Content-Type: application/json" -d '{"employee_id":"${u.employee_id}"}'`
            })),
            usage: {
                view_users: 'GET /api/test/login',
                login_by_emp_id: 'POST /api/test/login with { "employee_id": "EMP001" }',
                login_by_email: 'POST /api/test/login with { "email": "user@monks.com" }'
            }
        });

    } catch (error) {
        return NextResponse.json({
            error: 'Failed to fetch test users',
            details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}

/**
 * DELETE: Logout (clear mock session)
 */
export async function DELETE() {
    if (process.env.NODE_ENV !== 'development') {
        return new NextResponse('Not available in production', { status: 403 });
    }

    const cookieStore = await cookies();
    cookieStore.delete('mock-session');

    console.log('🔒 MOCK LOGOUT: Session cleared');

    return NextResponse.json({
        success: true,
        message: 'Mock session cleared',
        next_step: 'Navigate to /login to start fresh'
    });
}
