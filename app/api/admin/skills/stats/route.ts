import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is admin
    if (session.user.role !== "admin") {
        return new NextResponse("Forbidden", { status: 403 });
    }

    try {
        // Get usage statistics for all skills
        const { data, error } = await supabase
            .from("user_skills")
            .select("skill_id, proficiency, want_to_learn");

        if (error) {
            throw error;
        }

        // Aggregate statistics by skill_id
        const stats: Record<string, {
            usersWithExperience: number;
            usersWantingToLearn: number;
            totalUsers: number;
        }> = {};

        data.forEach((record) => {
            const skillId = record.skill_id;

            if (!stats[skillId]) {
                stats[skillId] = {
                    usersWithExperience: 0,
                    usersWantingToLearn: 0,
                    totalUsers: 0
                };
            }

            stats[skillId].totalUsers++;

            if (record.proficiency && record.proficiency > 0) {
                stats[skillId].usersWithExperience++;
            }

            if (record.want_to_learn) {
                stats[skillId].usersWantingToLearn++;
            }
        });

        return NextResponse.json(stats);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
