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

    if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const { data, error } = await supabaseAdmin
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
    const supabaseAdmin = createAdminClient();
    const session = await getServerSession(authOptions);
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
        file_url
    } = body;

    const { data, error } = await supabaseAdmin
        .from("user_certifications")
        .upsert({
            id: id || undefined, // Allow partial updates if ID exists
            user_id: params.id,
            skill_id,
            certification_name,
            issuing_organization,
            issue_date,
            expiry_date,
            file_url,
            updated_at: new Date().toISOString(),
        })
        .select()
        .single();

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}
