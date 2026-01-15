import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const { data, error } = await supabase
            .from("user_profiles")
            .select("id, email, name, image, role, title, team, department, country, region, manager_id, profile_completeness, created_at, updated_at")
            .order("name", { ascending: true });

        if (error) {
            throw error;
        }

        return NextResponse.json(data);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
