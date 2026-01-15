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
        const { data, error } = await supabase
            .from("user_profiles")
            .select("id, name, email")
            .in("role", ["manager", "admin"])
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
