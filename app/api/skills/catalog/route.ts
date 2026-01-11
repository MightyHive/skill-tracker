import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

export async function GET() {
    const session = await getServerSession(authOptions);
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
