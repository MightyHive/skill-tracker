import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // Fetch distinct teams from user_profiles
    const { data, error } = await supabase
        .from("user_profiles")
        .select("team")
        .not("team", "is", null);

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    // Extract unique team names and filter out empty strings
    const teams = Array.from(new Set(data.map(p => p.team))).filter(Boolean);

    return NextResponse.json(teams);
}
