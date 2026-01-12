import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const supabaseAdmin = createAdminClient();
    const session = await getServerSession(authOptions);
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const skillId = searchParams.get("skillId");
    const proficiency = searchParams.get("proficiency") || "0";
    const team = searchParams.get("team");

    try {
        let query = supabaseAdmin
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
    } catch (error: any) {
        return new NextResponse(error.message, { status: 500 });
    }
}
