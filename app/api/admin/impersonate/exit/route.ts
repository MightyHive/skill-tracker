import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
    try {
        // Clear impersonation cookies
        const cookieStore = await cookies();
        cookieStore.delete("impersonated_user_id");
        cookieStore.delete("actual_admin_id");

        return NextResponse.json({
            success: true,
            message: "Exited impersonation successfully",
        });
    } catch (error) {
        console.error("Exit impersonation error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
