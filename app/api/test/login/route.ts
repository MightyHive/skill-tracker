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
 * ⚠️ Temporarily bypasses SSL for local development
 * 
 * Usage:
 * POST /api/test/login
 * Body: { "employee_id": "EMP001" } or { "email": "user@monks.com" }
 */

// DEVELOPMENT ONLY: Bypass SSL certificate validation
// This is ONLY for the test route and ONLY in development
if (process.env.NODE_ENV === 'development') {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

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

        // STEP 1: Check if user exists in auth.users by email
        // We can't use getUserById because the user_profiles.id might not match auth.users.id
        const { data: authUsers, error: listError } = await supabase.auth.admin.listUsers();

        if (listError) {
            console.error('Failed to list auth users:', listError);
        }

        const existingAuthUser = authUsers?.users.find(u => u.email === user.email);

        // STEP 2: Create auth user if they don't exist
        if (!existingAuthUser) {
            console.log('📝 Creating new auth user for:', user.email);

            // Try creating with minimal params first
            const { data: newAuthUser, error: createError } = await supabase.auth.admin.createUser({
                email: user.email,
                email_confirm: true,
            });

            if (createError) {
                console.error('❌ Failed to create auth user:', {
                    error: createError.message,
                    code: createError.code,
                    status: createError.status
                });

                // Return a helpful error with instructions
                return NextResponse.json({
                    error: 'Cannot create auth user automatically',
                    details: createError.message,
                    solution: 'Please sign in with Google OAuth once to create your auth user, then you can use mock login',
                    instructions: [
                        '1. Go to http://localhost:3000',
                        '2. Click "Sign in with Google"',
                        '3. Complete the Google OAuth flow',
                        '4. After that, you can use this mock login endpoint'
                    ],
                    debug: {
                        email: user.email,
                        error_code: createError.code,
                        error_status: createError.status
                    }
                }, { status: 500 });
            }

            console.log('✅ Auth user created:', newAuthUser.user?.email);
        } else {
            console.log('✅ Auth user already exists:', existingAuthUser.email);
        }

        // STEP 3: Generate a magic link session
        const { data: sessionData, error: sessionError } = await supabase.auth.admin.generateLink({
            type: 'magiclink',
            email: user.email,
        });

        if (sessionError || !sessionData) {
            console.error('Failed to generate session link:', sessionError);
            return NextResponse.json({
                error: 'Failed to create session',
                details: sessionError?.message || 'Could not generate auth link'
            }, { status: 500 });
        }

        console.log('🔓 MOCK LOGIN SUCCESS:', {
            user_id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            employee_id: user.employee_id,
        });

        // STEP 4: Redirect to the magic link URL which will establish the session
        return NextResponse.redirect(sessionData.properties.action_link);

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
