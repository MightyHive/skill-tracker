import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const skillId = searchParams.get("skillId");
    const proficiency = searchParams.get("proficiency") || "0";
    const team = searchParams.get("team");

    try {
        let query = supabase
            .from("user_profiles")
            .select(`
        id,
        name,
        email,
        title,
        team,
        department,
        region,
        slack_id,
        user_skills${skillId ? '!inner' : ''} (
          proficiency,
          skill_id,
          has_cert,
          skill_catalog (
            name
          )
        )
      `)

        if (skillId) {
            query = query.eq("user_skills.skill_id", skillId);
            // Default to at least Beginner (1) if no proficiency is selected
            // This ensures we only return people who have assessed the skill
            const minProficiency = parseInt(proficiency) || 1;
            query = query.gte("user_skills.proficiency", minProficiency);
        }

        if (team) {
            query = query.ilike("team", `%${team}%`);
        }

        const { data: users, error } = await query;

        if (error) throw error;

        return NextResponse.json(users);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
