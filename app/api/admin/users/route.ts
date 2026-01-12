import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { data, error } = await supabase
        .from("user_profiles")
        .select("*")
        .order("name", { ascending: true });

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}
