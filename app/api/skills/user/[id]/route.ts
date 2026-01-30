import { NextResponse, NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { withApiSecurity } from "@/lib/api-security";

export const dynamic = 'force-dynamic';

/**
 * GET /api/skills/user/[id]
 * Fetch skills for a specific user with RBAC enforcement.
 */
export const GET = withApiSecurity(
    async (request: NextRequest, { session }) => {
        // Extract ID from URL manually as withApiSecurity takes NextRequest
        const id = request.nextUrl.pathname.split('/').pop()!;
        const supabase = await createClient();

        // Only allow users to fetch their own skills unless they are managers or admins
        if (session?.user.id !== id && !session?.user.is_manager && session?.user.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const { data, error } = await supabase
            .from("user_skills")
            .select("*")
            .eq("user_id", id);

        if (error) throw error;
        return NextResponse.json(data);
    },
    { requireAuth: true }
);

/**
 * POST /api/skills/user/[id]
 * Upsert or delete a user's skill assessment.
 */
export const POST = withApiSecurity(
    async (request: NextRequest, { session }) => {
        const id = request.nextUrl.pathname.split('/').pop()!;
        const supabase = await createClient();

        // Standard safety check: Users can only update their own skills
        if (session!.user.id !== id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json();
        const { skillId, proficiency, wantToLearn, hasCert } = body;

        // If proficiency is explicitly null/undefined and no flags are set, delete the record
        if ((proficiency === null || proficiency === undefined) && !wantToLearn && !hasCert) {
            const { error } = await supabase
                .from("user_skills")
                .delete()
                .eq("user_id", id)
                .eq("skill_id", skillId);

            if (error) throw error;
            return NextResponse.json({ deleted: true });
        }

        // Otherwise upsert the skill record
        const { data, error } = await supabase
            .from("user_skills")
            .upsert({
                user_id: id,
                skill_id: skillId,
                proficiency: proficiency !== null && proficiency !== undefined ? proficiency : null,
                want_to_learn: !!wantToLearn,
                has_cert: !!hasCert,
                updated_at: new Date().toISOString(),
            }, {
                onConflict: "user_id,skill_id"
            })
            .select()
            .single();

        if (error) throw error;
        return NextResponse.json(data);
    },
    {
        requireAuth: true,
        rateLimitTier: 'authenticated'
    }
);
