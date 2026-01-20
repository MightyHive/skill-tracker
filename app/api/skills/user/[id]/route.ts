import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // Only allow users to fetch their own skills unless they are managers or admins
    if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const { data, error } = await supabase
        .from("user_skills")
        .select("*")
        .eq("user_id", params.id);

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    if (session.user.id !== params.id) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const body = await request.json();
    const { skillId, proficiency, wantToLearn, hasCert } = body;

    // If proficiency is explicitly null/undefined and no flags are set, delete the record
    // Note: proficiency === 0 means user clicked "None" and should be saved, not deleted
    if ((proficiency === null || proficiency === undefined) && !wantToLearn && !hasCert) {
        const { error } = await supabase
            .from("user_skills")
            .delete()
            .eq("user_id", params.id)
            .eq("skill_id", skillId);

        if (error) {
            return new NextResponse(error.message, { status: 500 });
        }

        return NextResponse.json({ deleted: true });
    }

    // Otherwise upsert the skill
    // proficiency can be: 0 (explicit None), 1-5 (levels), or null (only flags set)
    const { data, error } = await supabase
        .from("user_skills")
        .upsert({
            user_id: params.id,
            skill_id: skillId,
            proficiency: proficiency !== null && proficiency !== undefined ? proficiency : null,
            want_to_learn: wantToLearn || false,
            has_cert: hasCert || false,
            updated_at: new Date().toISOString(),
        }, {
            onConflict: "user_id,skill_id"
        })
        .select()
        .single();

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}
