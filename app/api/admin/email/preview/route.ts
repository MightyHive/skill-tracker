import { NextResponse } from "next/server";
import { getUserSession } from "@/lib/supabase-server";

export async function GET() {
    const session = await getUserSession();
    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
            <div style="background: linear-gradient(to right, #2563eb, #7c3aed); padding: 40px; border-radius: 8px 8px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.025em;">Welcome to Skill Tracker</h1>
            </div>
            <div style="padding: 40px; background: white; border-radius: 0 0 8px 8px;">
                <p style="font-size: 18px; color: #1f2937; margin-bottom: 24px;">Hello <strong>Yoann Leny</strong>,</p>
                <p style="font-size: 16px; color: #4b5563; line-height: 1.6; margin-bottom: 24px;">
                    Your profile has been initialized on the enterprise Skill Tracker platform. This tool enables our teams to efficiently map expertise across the organization and connect the right talent with high-impact projects.
                </p>
                <div style="margin: 40px 0; text-align: center;">
                    <a href="https://skill-tracker.monks.com/home" 
                       style="background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 16px; display: inline-block; transition: all 0.2s;">
                       Complete Your Profile
                    </a>
                </div>
                <div style="padding-top: 30px; border-top: 1px solid #f3f4f6; text-align: center;">
                    <p style="font-size: 14px; color: #9ca3af; margin: 0;">
                        Please use your <strong>@monks.com</strong> Google or OneLogin credentials to access the platform.
                    </p>
                </div>
            </div>
            <div style="text-align: center; margin-top: 24px;">
                <p style="font-size: 12px; color: #9ca3af;">
                    © ${new Date().getFullYear()} Media.Monks • Professional Development Tools
                </p>
            </div>
        </div>
    `;

    return new Response(html, {
        headers: { "Content-Type": "text/html" },
    });
}
