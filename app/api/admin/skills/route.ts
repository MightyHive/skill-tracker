import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

// Create a new skill
export async function POST(request: Request) {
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
        const { name, category, description } = body;

        // Validate required fields
        if (!name || !category) {
            return new NextResponse("Name and category are required", { status: 400 });
        }

        // Check if skill name already exists
        const { data: existing } = await supabase
            .from("skill_catalog")
            .select("id")
            .eq("name", name)
            .single();

        if (existing) {
            return new NextResponse("A skill with this name already exists", { status: 409 });
        }

        // Create the skill
        const { data, error } = await supabase
            .from("skill_catalog")
            .insert({
                name,
                category,
                description: description || null,
                is_active: true
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return NextResponse.json(data, { status: 201 });
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
