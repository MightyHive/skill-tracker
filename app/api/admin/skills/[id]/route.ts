import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

// Update a skill
export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is admin
    if (session.user.role !== "admin") {
        return new NextResponse("Forbidden", { status: 403 });
    }

    try {
        const body = await request.json();
        const { name, category, description, is_active } = body;

        // Check if skill exists
        const { data: existing, error: fetchError } = await supabase
            .from("skill_catalog")
            .select("*")
            .eq("id", params.id)
            .single();

        if (fetchError || !existing) {
            return new NextResponse("Skill not found", { status: 404 });
        }

        // If name is being changed, check for uniqueness
        if (name && name !== existing.name) {
            const { data: duplicate } = await supabase
                .from("skill_catalog")
                .select("id")
                .eq("name", name)
                .single();

            if (duplicate) {
                return new NextResponse("A skill with this name already exists", { status: 409 });
            }
        }

        // Build update object
        const updates: any = {};
        if (name !== undefined) updates.name = name;
        if (category !== undefined) updates.category = category;
        if (description !== undefined) updates.description = description;
        if (is_active !== undefined) updates.is_active = is_active;

        // Update the skill
        const { data, error } = await supabase
            .from("skill_catalog")
            .update(updates)
            .eq("id", params.id)
            .select()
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

// Delete a skill
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is admin
    if (session.user.role !== "admin") {
        return new NextResponse("Forbidden", { status: 403 });
    }

    try {
        // Get count of users affected
        const { count } = await supabase
            .from("user_skills")
            .select("*", { count: 'exact', head: true })
            .eq("skill_id", params.id);

        // Delete the skill (cascading delete will handle user_skills)
        const { error } = await supabase
            .from("skill_catalog")
            .delete()
            .eq("id", params.id);

        if (error) {
            throw error;
        }

        return NextResponse.json({
            message: "Skill deleted successfully",
            affectedUsers: count || 0
        });
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
