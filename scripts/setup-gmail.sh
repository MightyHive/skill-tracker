#!/bin/bash

# Gmail Email Service Setup Script
# This script helps you configure Gmail for sending skill assessment reminders

echo "📧 Gmail Email Service Setup"
echo "============================"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "⚠️  .env.local file not found. Creating from .env.example..."
    cp .env.example .env.local
    echo "✅ Created .env.local"
fi

echo "This script will help you configure Gmail for sending emails."
echo ""
echo "📋 Prerequisites:"
echo "   1. Gmail or Google Workspace account"
echo "   2. 2-Factor Authentication enabled"
echo "   3. App Password generated"
echo ""
echo "🔗 To create an App Password:"
echo "   1. Go to: https://myaccount.google.com/security"
echo "   2. Enable 2-Step Verification (if not already)"
echo "   3. Go to App passwords"
echo "   4. Select 'Mail' and 'Other (Custom name)'"
echo "   5. Enter 'Skill Tracker' as the name"
echo "   6. Copy the 16-character password"
echo ""

read -p "Have you created an App Password? (y/n): " has_password

if [ "$has_password" != "y" ]; then
    echo ""
    echo "❌ Please create an App Password first, then run this script again."
    echo "   Visit: https://myaccount.google.com/apppasswords"
    exit 1
fi

echo ""
echo "📝 Enter your Gmail configuration:"
echo ""

read -p "Gmail address (e.g., your-email@monks.com): " gmail_user
read -p "App Password (16 characters, no spaces): " gmail_password

# Validate inputs
if [ -z "$gmail_user" ] || [ -z "$gmail_password" ]; then
    echo ""
    echo "❌ Error: Email and password are required."
    exit 1
fi

# Remove spaces from password
gmail_password=$(echo "$gmail_password" | tr -d ' ')

# Check if password is 16 characters
if [ ${#gmail_password} -ne 16 ]; then
    echo ""
    echo "⚠️  Warning: App Password should be 16 characters."
    echo "   You entered: ${#gmail_password} characters"
    read -p "Continue anyway? (y/n): " continue_anyway
    if [ "$continue_anyway" != "y" ]; then
        exit 1
    fi
fi

echo ""
echo "💾 Updating .env.local..."

# Check if variables already exist
if grep -q "GMAIL_USER=" .env.local; then
    # Update existing
    sed -i.bak "s|^GMAIL_USER=.*|GMAIL_USER=$gmail_user|" .env.local
    sed -i.bak "s|^GMAIL_APP_PASSWORD=.*|GMAIL_APP_PASSWORD=$gmail_password|" .env.local
    rm .env.local.bak 2>/dev/null
    echo "✅ Updated existing Gmail configuration"
else
    # Add new
    echo "" >> .env.local
    echo "# Gmail SMTP Configuration" >> .env.local
    echo "GMAIL_USER=$gmail_user" >> .env.local
    echo "GMAIL_APP_PASSWORD=$gmail_password" >> .env.local
    echo "✅ Added Gmail configuration"
fi

echo ""
echo "🧪 Testing email configuration..."
echo ""

# Create a test script
cat > /tmp/test-email-config.js << 'EOF'
const nodemailer = require('nodemailer');

async function testConfig() {
    try {
        const transporter = nodemailer.createTransporter({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD,
            },
        });

        console.log('🔄 Verifying connection...');
        await transporter.verify();
        console.log('✅ Email configuration is valid!');
        console.log('📧 Ready to send emails from:', process.env.GMAIL_USER);
        return true;
    } catch (error) {
        console.error('❌ Configuration test failed:', error.message);
        console.error('');
        console.error('Common issues:');
        console.error('  - App Password is incorrect');
        console.error('  - 2FA is not enabled');
        console.error('  - Gmail account is not accessible');
        return false;
    }
}

testConfig().then(success => {
    process.exit(success ? 0 : 1);
});
EOF

# Load env vars and test
export $(grep -v '^#' .env.local | xargs)
node /tmp/test-email-config.js
test_result=$?

# Cleanup
rm /tmp/test-email-config.js

echo ""
if [ $test_result -eq 0 ]; then
    echo "🎉 Setup complete!"
    echo ""
    echo "📋 Next steps:"
    echo "   1. Restart your development server: npm run dev"
    echo "   2. Go to Team Compliance page"
    echo "   3. Click the mail icon to send a test reminder"
    echo ""
    echo "📖 For more information, see:"
    echo "   - GMAIL_EMAIL_SETUP.md"
    echo "   - EMAIL_REMINDER_FEATURE.md"
else
    echo "⚠️  Setup completed but configuration test failed."
    echo ""
    echo "Please check:"
    echo "   1. App Password is correct (16 characters)"
    echo "   2. 2-Factor Authentication is enabled"
    echo "   3. Gmail account is accessible"
    echo ""
    echo "You can manually edit .env.local to fix the configuration."
fi

echo ""
