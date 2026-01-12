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
        user_skills!inner (
          proficiency,
          skill_id,
          skill_catalog (
            name
          )
        )
      `)
            .gte("user_skills.proficiency", parseInt(proficiency));

        if (skillId) {
            query = query.eq("user_skills.skill_id", skillId);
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
