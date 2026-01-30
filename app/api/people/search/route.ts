import { NextResponse, NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { withApiSecurity } from "@/lib/api-security";

export const dynamic = 'force-dynamic';

/**
 * GET /api/people/search
 * Optimized people search with standardized security and rate limiting.
 */
export const GET = withApiSecurity(
    async (request: NextRequest) => {
        const supabase = await createClient();
        const { searchParams } = new URL(request.url);

        const skillId = searchParams.get("skillId");
        const proficiency = searchParams.get("proficiency") || "0";
        const team = searchParams.get("team");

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
            `);

        if (skillId) {
            query = query.eq("user_skills.skill_id", skillId);
            const minProficiency = parseInt(proficiency) || 1;
            query = query.gte("user_skills.proficiency", minProficiency);
        }

        if (team) {
            query = query.ilike("team", `%${team}%`);
        }

        const { data: users, error } = await query;
        if (error) throw error;

        return NextResponse.json(users);
    },
    {
        requireAuth: true,
        rateLimitTier: 'public' // Search is more resource intensive
    }
);
