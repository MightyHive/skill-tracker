import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const { data, error } = await supabase
            .from("user_profiles")
            .select("id, email, name, image, role, title, team, department, country, region, manager_id, manager_name, profile_completeness, created_at, updated_at")
            .order("name", { ascending: true });

        if (error) {
            throw error;
        }

        // 1. Build Adjacency List (Manager -> Direct Reports)
        const reportsMap = new Map<string, string[]>();
        data?.forEach(u => {
            if (u.manager_id) {
                if (!reportsMap.has(u.manager_id)) {
                    reportsMap.set(u.manager_id, []);
                }
                reportsMap.get(u.manager_id)!.push(u.id);
            }
        });

        // 2. Recursive function to count total downline
        const memo = new Map<string, number>();
        const getDownlineCount = (userId: string, visited = new Set<string>()): number => {
            if (visited.has(userId)) return 0; // Cycle detected
            if (memo.has(userId)) return memo.get(userId)!;

            visited.add(userId);
            const directs = reportsMap.get(userId) || [];
            let count = directs.length; // Count direct reports

            for (const reportId of directs) {
                // Add the downline of each direct report
                count += getDownlineCount(reportId, new Set(visited));
            }

            memo.set(userId, count);
            return count;
        };

        // 3. Compute fields for each user
        const enhancedData = data?.map(user => {
            const totalTeamMembers = getDownlineCount(user.id);
            return {
                ...user,
                is_manager: totalTeamMembers > 0, // True if they have any downline
                total_team_members: totalTeamMembers
            };
        });

        return NextResponse.json(enhancedData);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}

export async function POST(request: Request) {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const { users } = await request.json(); // Expecting array of { email, name, image? }

        if (!users || !Array.isArray(users)) {
            return new NextResponse("Invalid request body", { status: 400 });
        }

        const results = [];
        const errors = [];

        // Import the email service inside the function to avoid server-side issues
        const { sendWelcomeEmail } = await import("@/lib/email");

        for (const user of users) {
            // Check if user already exists
            const { data: existing } = await supabase
                .from("user_profiles")
                .select("id")
                .eq("email", user.email)
                .single();

            if (existing) {
                errors.push({ email: user.email, message: "User already exists" });
                continue;
            }

            // Provision user in Auth (this usually requires service role or admin context)
            // For simplicity in this demo, we upsert into user_profiles. 
            // In a real app, you might use supabase.auth.admin.createUser
            const { data, error } = await supabase
                .from("user_profiles")
                .insert({
                    email: user.email,
                    name: user.name,
                    image: user.image,
                    role: "team_member",
                    profile_completeness: 0,
                    updated_at: new Date().toISOString(),
                })
                .select()
                .single();

            if (error) {
                errors.push({ email: user.email, error });
            } else {
                results.push(data);
                // Trigger welcome email (non-blocking)
                sendWelcomeEmail(user.email, user.name).catch(e =>
                    console.error(`Failed to send email to ${user.email}:`, e)
                );
            }
        }

        return NextResponse.json({
            success: true,
            created: results,
            failed: errors,
        });

    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
