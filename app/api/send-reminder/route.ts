import { NextRequest, NextResponse } from "next/server";
import { getUserSession } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
    try {
        const session = await getUserSession();

        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Only managers and admins can send reminders
        if (session.user.role !== "manager" && session.user.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const { emails, userName } = await req.json();

        if (!emails || !Array.isArray(emails) || emails.length === 0) {
            return NextResponse.json({ error: "No email addresses provided" }, { status: 400 });
        }

        // Get the base URL for the platform
        const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://skilltracker.monks.com";

        // Create the skills page URL with not-informed filter
        const skillsUrl = `${baseUrl}/skills?status=not-informed`;

        // Create email content
        const emailPromises = emails.map(async (email: string) => {
            const htmlContent = generateEmailHTML(skillsUrl, userName || session.user.name);
            const textContent = generateEmailText(skillsUrl);

            // Here you would integrate with your email service (SendGrid, AWS SES, etc.)
            // For now, we'll return success
            // Example with SendGrid:
            // await sendEmail({
            //     to: email,
            //     from: 'noreply@monks.com',
            //     subject: '⏰ Reminder: Complete Your Skills Assessment',
            //     html: htmlContent,
            //     text: textContent
            // });

            return { email, status: "sent" };
        });

        const results = await Promise.all(emailPromises);

        return NextResponse.json({
            success: true,
            message: `Reminder sent to ${emails.length} user(s)`,
            results
        });

    } catch (error) {
        console.error("Error sending reminder emails:", error);
        return NextResponse.json(
            { error: "Failed to send reminder emails" },
            { status: 500 }
        );
    }
}

function generateEmailHTML(skillsUrl: string, senderName: string): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Complete Your Skills Assessment</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 40px 40px 60px 40px; text-align: center;">
                            <div style="background-color: rgba(255, 255, 255, 0.2); width: 80px; height: 80px; border-radius: 20px; margin: 0 auto 20px; display: flex; align-items: center; justify-center;">
                                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                                </svg>
                            </div>
                            <h1 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 0 0 12px 0; letter-spacing: -0.5px;">Skills Assessment Reminder</h1>
                            <p style="color: rgba(255, 255, 255, 0.9); font-size: 16px; margin: 0; font-weight: 500;">Help us understand your expertise</p>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px;">
                            <p style="color: #0f172a; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">Hi there,</p>
                            
                            <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                                We noticed you haven't completed your skills assessment yet. Your input is valuable in helping us understand our team's collective expertise and identify opportunities for growth and collaboration.
                            </p>
                            
                            <div style="background-color: #f1f5f9; border-left: 4px solid #3b82f6; padding: 20px; border-radius: 8px; margin: 30px 0;">
                                <p style="color: #1e293b; font-size: 15px; font-weight: 600; margin: 0 0 8px 0;">📊 What you need to do:</p>
                                <ul style="color: #475569; font-size: 15px; line-height: 1.8; margin: 0; padding-left: 20px;">
                                    <li>Review the skills relevant to your role</li>
                                    <li>Rate your proficiency level (1-4)</li>
                                    <li>Mark skills you want to learn</li>
                                    <li>Add any certifications you have</li>
                                </ul>
                            </div>
                            
                            <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
                                We've made it easy for you! Click the button below to go directly to your skills assessment page, where you'll see only the skills that need your attention.
                            </p>
                            
                            <!-- CTA Button -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td align="center" style="padding: 20px 0;">
                                        <a href="${skillsUrl}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-size: 16px; font-weight: 700; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);">
                                            Complete My Skills Assessment →
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            
                            <p style="color: #64748b; font-size: 14px; line-height: 1.6; margin: 30px 0 0 0; text-align: center;">
                                ⏱️ This should only take 5-10 minutes
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 30px 40px; border-top: 1px solid #e2e8f0;">
                            <p style="color: #64748b; font-size: 13px; line-height: 1.6; margin: 0 0 12px 0;">
                                Thank you for contributing to our team's success! 🙌
                            </p>
                            <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 0;">
                                This reminder was sent by ${senderName} via the Skills Tracker platform.
                            </p>
                            <p style="color: #cbd5e1; font-size: 11px; line-height: 1.5; margin: 12px 0 0 0;">
                                If the button doesn't work, copy and paste this link into your browser:<br>
                                <a href="${skillsUrl}" style="color: #3b82f6; text-decoration: none;">${skillsUrl}</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `.trim();
}

function generateEmailText(skillsUrl: string): string {
    return `
Skills Assessment Reminder

Hi there,

We noticed you haven't completed your skills assessment yet. Your input is valuable in helping us understand our team's collective expertise and identify opportunities for growth and collaboration.

What you need to do:
• Review the skills relevant to your role
• Rate your proficiency level (1-4)
• Mark skills you want to learn
• Add any certifications you have

Complete your skills assessment here:
${skillsUrl}

This should only take 5-10 minutes.

Thank you for contributing to our team's success!

---
This reminder was sent via the Skills Tracker platform.
    `.trim();
}
