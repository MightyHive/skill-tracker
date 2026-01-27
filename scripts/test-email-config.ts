// Test email configuration
import { config } from 'dotenv';
import { verifyEmailConfig } from '../lib/email-service';

// Load environment variables from .env.local
config({ path: '.env.local' });

async function test() {
    console.log('🧪 Testing email configuration...\n');

    const isValid = await verifyEmailConfig();

    if (isValid) {
        console.log('\n✅ Email configuration is working!');
        console.log('📧 Ready to send emails from:', process.env.GMAIL_USER);
        console.log('\n🎉 You can now send skill assessment reminders!');
        console.log('\nNext steps:');
        console.log('  1. Start dev server: npm run dev');
        console.log('  2. Go to Team Compliance page');
        console.log('  3. Click mail icon to send a test reminder');
    } else {
        console.log('\n❌ Email configuration test failed');
        console.log('\nPlease check:');
        console.log('  1. App Password is correct (16 characters)');
        console.log('  2. 2-Factor Authentication is enabled');
        console.log('  3. Gmail account is accessible');
    }
}

test().catch(console.error);
