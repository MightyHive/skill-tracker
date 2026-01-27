# 🚀 Gmail Email Setup - Quick Start

## ⚡ **Fastest Way to Get Started**

Run the automated setup script:

```bash
./scripts/setup-gmail.sh
```

The script will:
1. ✅ Guide you through creating an App Password
2. ✅ Validate your credentials
3. ✅ Test the email connection
4. ✅ Update your `.env.local` file automatically

---

## 📋 **Manual Setup (5 minutes)**

### **Step 1: Create App Password**

1. Go to https://myaccount.google.com/security
2. Enable **2-Step Verification** (if not already enabled)
3. Click **App passwords** (under 2-Step Verification)
4. Select:
   - App: **Mail**
   - Device: **Other (Custom name)**
5. Enter name: **Skill Tracker**
6. Click **Generate**
7. **Copy the 16-character password** (shown once!)

### **Step 2: Add to .env.local**

Add these lines to your `.env.local` file:

```env
# Gmail SMTP Configuration
GMAIL_USER=your-email@monks.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop

# Site URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

**Replace:**
- `your-email@monks.com` with your actual email
- `abcd efgh ijkl mnop` with your 16-character App Password

### **Step 3: Restart Dev Server**

```bash
npm run dev
```

### **Step 4: Test**

1. Go to **Team Compliance** page
2. Click the 📧 mail icon next to any user
3. Confirm and send
4. Check the recipient's inbox!

---

## ✅ **Verification**

To verify your configuration is working:

```bash
node -e "
const nodemailer = require('nodemailer');
require('dotenv').config({ path: '.env.local' });

const transporter = nodemailer.createTransporter({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
    },
});

transporter.verify()
    .then(() => console.log('✅ Email configuration is valid!'))
    .catch(err => console.error('❌ Configuration error:', err.message));
"
```

---

## 🎯 **What Happens Now**

When you click the mail icon in Team Compliance:

1. **Confirmation dialog appears** - Shows who will receive the email
2. **You confirm** - Click "Send Reminder"
3. **Email is sent** - Via Gmail SMTP
4. **User receives** - Beautiful HTML email with direct link
5. **Success toast** - Confirms email was sent

---

## 📧 **Email Details**

**From:** Your configured Gmail address  
**Subject:** ⏰ Reminder: Complete Your Skills Assessment  
**Content:** Professional HTML email with:
- Clear instructions
- Direct link to incomplete skills
- Time estimate (5-10 minutes)
- Your name as sender

---

## ⚠️ **Troubleshooting**

### **"Invalid login" error:**
- Check App Password is correct (16 characters)
- Ensure 2FA is enabled on your Google account
- Try generating a new App Password

### **"Connection timeout" error:**
- Check your internet connection
- Verify Gmail SMTP is not blocked by firewall
- Try using port 587 instead of 465

### **Emails going to spam:**
- Ask recipients to mark as "Not Spam"
- Use a professional email address
- Consider setting up SPF/DKIM records

---

## 📊 **Sending Limits**

**Gmail (personal):**
- 500 emails per day
- 100 recipients per email

**Google Workspace:**
- 2,000 emails per day
- 10,000 recipients per email

The system automatically adds a 200ms delay between emails to avoid rate limiting.

---

## 🔒 **Security Notes**

1. **Never commit `.env.local`** - It's in `.gitignore`
2. **App Password is safe** - It's app-specific, not your main password
3. **Revoke if needed** - Can revoke App Password anytime in Google settings
4. **Use service account for production** - See GMAIL_EMAIL_SETUP.md

---

## 📚 **More Information**

- **Full Setup Guide:** `GMAIL_EMAIL_SETUP.md`
- **Feature Documentation:** `EMAIL_REMINDER_FEATURE.md`
- **Email Service Code:** `lib/email-service.ts`

---

## 🎉 **You're Done!**

Your email service is now configured and ready to use!

**Test it now:**
1. Go to Team Compliance
2. Click 📧 next to a user
3. Send a test reminder

**Questions?** Check the full documentation in `GMAIL_EMAIL_SETUP.md`
