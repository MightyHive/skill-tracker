import { NextResponse } from "next/server";
import { createAdminClient, getUserSession } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabaseAdmin = createAdminClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { data, error } = await supabaseAdmin
        .from("skill_catalog")
        .select("*")
        .order("category", { ascending: true })
        .order("name", { ascending: true });

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}
