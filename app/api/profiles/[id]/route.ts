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
        .from("user_profiles")
        .select("*")
        .eq("id", params.id)
        .single();

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}

export async function PATCH(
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
    const { title, team, department, country, region } = body;

    const { data, error } = await supabase
        .from("user_profiles")
        .update({
            title,
            team,
            department,
            country,
            region,
            updated_at: new Date().toISOString(),
        })
        .eq("id", params.id)
        .select()
        .single();

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}
