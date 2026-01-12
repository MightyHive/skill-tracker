import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        // Fetch distinct teams from user_profiles
        const { data, error } = await supabase
            .from("user_profiles")
            .select("team")
            .not("team", "is", null);

        if (error) {
            throw error;
        }

        // Extract unique team names and filter out empty strings
        const teams = Array.from(new Set(data.map(p => p.team))).filter(Boolean);

        return NextResponse.json(teams);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
