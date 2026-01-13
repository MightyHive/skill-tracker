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

    if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const { data, error } = await supabase
        .from("user_certifications")
        .select("*")
        .eq("user_id", params.id)
        .order("expiry_date", { ascending: true });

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
    const {
        id,
        skill_id,
        certification_name,
        issuing_organization,
        issue_date,
        expiry_date,
        credential_id,
        verification_url,
        file_url
    } = body;

    const { data, error } = await supabase
        .from("user_certifications")
        .upsert({
            id: id || undefined, // Allow partial updates if ID exists
            user_id: params.id,
            skill_id,
            certification_name,
            issuing_organization,
            issue_date,
            expiry_date,
            credential_id,
            verification_url,
            file_url,
            updated_at: new Date().toISOString(),
        })
        .select()
        .single();

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    // Sync with user_skills if skill_id is provided
    if (skill_id) {
        await supabase
            .from("user_skills")
            .upsert({
                user_id: params.id,
                skill_id,
                has_cert: true,
                updated_at: new Date().toISOString(),
            }, {
                onConflict: "user_id,skill_id"
            });
    }

    return NextResponse.json(data);
}
