import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

/**
 * DEVELOPMENT ONLY: Simple Mock Login Route
 * 
 * Simplified version that doesn't require Supabase connection
 * Just for testing purposes to see what the mock system looks like
 */

export async function GET() {
    // CRITICAL: Only allow in development
    if (process.env.NODE_ENV !== 'development') {
        return new NextResponse('Not available in production', { status: 403 });
    }

    // Example test users (replace with your actual data)
    const exampleUsers = [
        {
            employee_id: "EMP001",
            email: "admin@monks.com",
            name: "Admin User",
            role: "admin",
            login_command: `curl -X POST http://localhost:3000/api/test/login -H "Content-Type: application/json" -d '{"employee_id":"EMP001"}'`
        },
        {
            employee_id: "EMP002",
            email: "manager@monks.com",
            name: "Manager User",
            role: "manager",
            login_command: `curl -X POST http://localhost:3000/api/test/login -H "Content-Type: application/json" -d '{"employee_id":"EMP002"}'`
        },
        {
            employee_id: "EMP003",
            email: "user@monks.com",
            name: "Team Member",
            role: "team_member",
            login_command: `curl -X POST http://localhost:3000/api/test/login -H "Content-Type: application/json" -d '{"employee_id":"EMP003"}'`
        }
    ];

    return NextResponse.json({
        message: '🚀 Mock Login System (Simplified)',
        note: 'This is a simplified version for local testing',
        ssl_note: 'Full database connection requires SSL cert setup - see docs/LOCAL_SSL_SETUP.md',
        quick_test: 'Use the example users below or check your actual database',
        example_users: exampleUsers,
        usage: {
            view_users: 'GET /api/test/login',
            login_by_id: 'POST /api/test/login with { "employee_id": "EMP001" }',
            login_by_email: 'POST /api/test/login with { "email": "user@monks.com" }'
        },
        actual_database: {
            note: 'To fetch real users from your database, fix SSL cert issue',
            guide: 'See docs/LOCAL_SSL_SETUP.md',
            or: 'Query your Supabase database directly in the Supabase dashboard'
        }
    });
}
