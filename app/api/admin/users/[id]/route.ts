import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export async function PATCH(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await request.json();
    const { role, team } = body;

    const updateData: any = {};
    if (role !== undefined) updateData.role = role;
    if (team !== undefined) updateData.team = team;

    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
        .from("user_profiles")
        .update(updateData)
        .eq("id", params.id)
        .select()
        .single();

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}
