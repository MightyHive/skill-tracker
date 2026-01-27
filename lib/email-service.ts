import * as nodemailer from 'nodemailer';

/**
 * Email service for sending skill assessment reminders
 * Supports both Gmail SMTP and Google Workspace
 */

interface EmailOptions {
    to: string | string[];
    subject: string;
    html: string;
    text: string;
}

/**
 * Create email transporter based on environment configuration
 */
function createTransporter() {
    // Option 1: Gmail SMTP (for development/simple setup)
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
        return nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD,
            },
            tls: {
                // For development - accept self-signed certificates
                rejectUnauthorized: process.env.NODE_ENV === 'production'
            }
        });
    }

    // Option 2: Google Workspace SMTP (for production)
    if (process.env.GOOGLE_WORKSPACE_USER && process.env.GOOGLE_WORKSPACE_PASSWORD) {
        return nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.GOOGLE_WORKSPACE_USER,
                pass: process.env.GOOGLE_WORKSPACE_PASSWORD,
            },
        });
    }

    // Fallback: Log to console (development mode)
    console.warn('⚠️  No email configuration found. Emails will be logged to console.');
    return nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true,
    });
}

/**
 * Send email using configured transporter
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
    try {
        const transporter = createTransporter();

        const fromEmail = process.env.GMAIL_USER
            || process.env.GOOGLE_WORKSPACE_USER
            || 'noreply@monks.com';

        const mailOptions = {
            from: {
                name: 'Skills Tracker',
                address: fromEmail
            },
            to: options.to,
            subject: options.subject,
            html: options.html,
            text: options.text,
        };

        const info = await transporter.sendMail(mailOptions);

        // If using stream transport (dev mode), log the email
        if ((info as any).message) {
            console.log('📧 Email (DEV MODE - Not actually sent):');
            console.log('To:', options.to);
            console.log('Subject:', options.subject);
            console.log('---');
            console.log((info as any).message.toString());
            console.log('---');
        } else {
            console.log('✅ Email sent successfully:', info.messageId);
        }

        return true;
    } catch (error) {
        console.error('❌ Error sending email:', error);
        throw error;
    }
}

/**
 * Send emails in batch with rate limiting
 */
export async function sendBatchEmails(
    emails: string[],
    subject: string,
    htmlTemplate: (email: string) => string,
    textTemplate: (email: string) => string,
    delayMs: number = 100 // Delay between emails to avoid rate limiting
): Promise<{ sent: string[]; failed: string[] }> {
    const results = {
        sent: [] as string[],
        failed: [] as string[],
    };

    for (const email of emails) {
        try {
            await sendEmail({
                to: email,
                subject,
                html: htmlTemplate(email),
                text: textTemplate(email),
            });
            results.sent.push(email);

            // Add delay to avoid rate limiting
            if (delayMs > 0 && emails.indexOf(email) < emails.length - 1) {
                await new Promise(resolve => setTimeout(resolve, delayMs));
            }
        } catch (error) {
            console.error(`Failed to send email to ${email}:`, error);
            results.failed.push(email);
        }
    }

    return results;
}

/**
 * Verify email configuration
 */
export async function verifyEmailConfig(): Promise<boolean> {
    try {
        const transporter = createTransporter();
        await transporter.verify();
        console.log('✅ Email configuration verified successfully');
        return true;
    } catch (error) {
        console.error('❌ Email configuration verification failed:', error);
        return false;
    }
}
