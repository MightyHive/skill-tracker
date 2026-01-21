import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";
import { validateRequest } from "@/lib/validate-request";
import { updateProfileSchema } from "@/lib/validation";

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

    try {
        if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
            return new NextResponse("Forbidden", { status: 403 });
        }

        // Fetch user profile with optional manager info
        const { data, error } = await supabase
            .from("user_profiles")
            .select(`
                id, email, name, image, role, title, team, department, 
                country, region, employee_id, manager_id,
                profile_completeness, created_at, updated_at,
                manager:user_profiles!manager_id(name)
            `)
            .eq("id", params.id)
            .single();

        if (error) {
            console.error("Profile fetch error:", {
                userId: params.id,
                error: error.message,
                code: error.code,
                details: error.details
            });
            throw error;
        }

        if (!data) {
            return new NextResponse("Profile not found", { status: 404 });
        }

        return NextResponse.json(data);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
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

    try {
        if (session.user.id !== params.id) {
            return new NextResponse("Forbidden", { status: 403 });
        }

        // Validate request body
        const validation = await validateRequest(request, updateProfileSchema);
        if (validation.error) {
            return validation.error;
        }

        const { title, team, department, country, region, employee_id, manager_id } = validation.data;

        // Calculate profile completeness
        // Fields that count towards completion: title, team, department, country, region, employee_id, manager_id
        const fields = [title, team, department, country, region, employee_id, manager_id];
        const filledFields = fields.filter(f => f && typeof f === 'string' && f.trim() !== "").length;
        const profile_completeness = Math.round((filledFields / fields.length) * 100);

        const { data, error } = await supabase
            .from("user_profiles")
            .update({
                title,
                team,
                department,
                country,
                region,
                employee_id,
                manager_id,
                profile_completeness,
                updated_at: new Date().toISOString(),
            })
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
