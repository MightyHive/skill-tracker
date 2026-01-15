import { NextResponse } from "next/server";
import { getUserSession } from "@/lib/supabase-server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
    try {
        const session = await getUserSession();

        if (!session || session.user.role !== "admin") {
            return NextResponse.json(
                { error: "Unauthorized - Admin access required" },
                { status: 403 }
            );
        }

        const { userId } = await request.json();

        if (!userId) {
            return NextResponse.json(
                { error: "userId is required" },
                { status: 400 }
            );
        }

        // Store impersonation in cookie
        const cookieStore = await cookies();
        cookieStore.set("impersonated_user_id", userId, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 24, // 24 hours
        });

        // Also store the actual admin's ID for tracking
        cookieStore.set("actual_admin_id", session.user.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 24, // 24 hours
        });

        return NextResponse.json({
            success: true,
            message: "Impersonation started successfully",
        });
    } catch (error) {
        console.error("Impersonation error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
