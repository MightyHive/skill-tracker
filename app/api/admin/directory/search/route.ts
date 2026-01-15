import { NextResponse } from "next/server";
import { getUserSession } from "@/lib/supabase-server";
import { searchDirectoryUsers } from "@/lib/google-directory";

export async function GET(request: Request) {
    const session = await getUserSession();
    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");

    if (!query || query.length < 2) {
        return NextResponse.json([]);
    }

    try {
        const users = await searchDirectoryUsers(query);
        return NextResponse.json(users);
    } catch (error) {
        console.error("DIRECTORY_SEARCH_ERROR:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
