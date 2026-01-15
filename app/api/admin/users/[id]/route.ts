import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export async function PATCH(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const body = await request.json();
        const { role, team } = body;

        const updateData: Record<string, string> = {
            updated_at: new Date().toISOString()
        };
        if (role !== undefined) updateData.role = role;
        if (team !== undefined) updateData.team = team;

        const { data, error } = await supabase
            .from("user_profiles")
            .update(updateData)
            .eq("id", params.id)
            .select("id, email, name, image, role, title, team, department, country, region, manager_id, profile_completeness, created_at, updated_at")
            .single();

        if (error) {
            throw error;
        }

        return NextResponse.json(data);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const { error } = await supabase
            .from("user_profiles")
            .delete()
            .eq("id", params.id);

        if (error) {
            throw error;
        }

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
