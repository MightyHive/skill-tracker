import { Resend } from "resend";

const resendKey = process.env.RESEND_API_KEY;
const resend = resendKey ? new Resend(resendKey) : null;

export async function sendWelcomeEmail(email: string, name: string) {
    if (!resend) {
        console.warn(`EMAIL_SERVICE: No Resend API key. Mocking email to ${email}`);
        return { id: "mock-id", success: true };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: "Skill Tracker <onboarding@skill-tracker.monks.com>",
            to: [email],
            subject: "Welcome to the Skill Tracker!",
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded: 12px;">
                    <div style="background: linear-gradient(to right, #2563eb, #7c3aed); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0; font-size: 24px;">Welcome to the Skill Tracker</h1>
                    </div>
                    <div style="padding: 30px; background: white;">
                        <p style="font-size: 16px; color: #374151;">Hello <strong>${name}</strong>,</p>
                        <p style="font-size: 16px; color: #374151; line-height: 1.5;">
                            Your profile has been initialized on the enterprise Skill Tracker platform. This tool helps us map expertise across the organization and find the right talent for the right projects.
                        </p>
                        <div style="margin: 35px 0; text-align: center;">
                            <a href="https://skill-tracker.monks.com/home" 
                               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
                               Complete Your Profile
                            </a>
                        </div>
                        <p style="font-size: 14px; color: #6b7280;">
                            Please log in using your @monks.com Google or OneLogin account to get started.
                        </p>
                    </div>
                </div>
            `,
        });

        if (error) throw error;
        return { id: data?.id, success: true };
    } catch (error) {
        console.error("EMAIL_ERROR:", error);
        return { success: false, error };
    }
}
