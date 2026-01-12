import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabaseAdmin = createAdminClient();
    const session = await getServerSession(authOptions);
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // Only allow users to fetch their own skills unless they are managers or admins
    if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const { data, error } = await supabaseAdmin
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
    const supabaseAdmin = createAdminClient();
    const session = await getServerSession(authOptions);
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    if (session.user.id !== params.id) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const body = await request.json();
    const { skillId, proficiency, wantToLearn, hasCert } = body;

    const { data, error } = await supabaseAdmin
        .from("user_skills")
        .upsert({
            user_id: params.id,
            skill_id: skillId,
            proficiency,
            want_to_learn: wantToLearn,
            has_cert: hasCert,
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
