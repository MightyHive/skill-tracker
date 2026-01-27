# 📧 Gmail Email Configuration Guide

## 🎯 **Overview**

This guide will help you configure Gmail/Google Workspace to send skill assessment reminder emails.

---

## 📋 **Prerequisites**

- Google Workspace account (or Gmail account)
- Admin access to Google Workspace (for production)
- Node.js project with the Skill Tracker app

---

## 🚀 **Option 1: Gmail SMTP with Nodemailer (Recommended)**

This is the simplest approach using Gmail's SMTP server.

### **Step 1: Install Dependencies**

```bash
npm install nodemailer
npm install --save-dev @types/nodemailer
```

### **Step 2: Create App Password (Gmail)**

1. Go to your Google Account: https://myaccount.google.com/
2. Navigate to **Security**
3. Enable **2-Step Verification** (if not already enabled)
4. Go to **App passwords** (under 2-Step Verification)
5. Select app: **Mail**
6. Select device: **Other (Custom name)**
7. Enter name: **Skill Tracker**
8. Click **Generate**
9. **Copy the 16-character password** (you won't see it again!)

### **Step 3: Add Environment Variables**

Add to `.env.local`:

```env
# Gmail SMTP Configuration
GMAIL_USER=your-email@monks.com
GMAIL_APP_PASSWORD=your-16-char-app-password

# Site URL (should already exist)
NEXT_PUBLIC_SITE_URL=https://skilltracker.monks.com
```

### **Step 4: Update the API Route**

The email service configuration is already prepared in the code!

---

## 🔧 **Option 2: Google Workspace with Service Account (Production)**

For production use with Google Workspace, use a service account.

### **Step 1: Create Service Account**

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (or create new one)
3. Navigate to **IAM & Admin** → **Service Accounts**
4. Click **Create Service Account**
5. Name: `skilltracker-email-service`
6. Click **Create and Continue**
7. Skip role assignment (click **Continue**)
8. Click **Done**

### **Step 2: Enable Gmail API**

1. In Google Cloud Console, go to **APIs & Services** → **Library**
2. Search for **Gmail API**
3. Click **Enable**

### **Step 3: Create Credentials**

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **Service Account Key**
3. Select your service account
4. Key type: **JSON**
5. Click **Create**
6. **Download the JSON file** (keep it secure!)

### **Step 4: Domain-Wide Delegation**

1. In Google Workspace Admin Console: https://admin.google.com/
2. Go to **Security** → **API Controls** → **Domain-wide Delegation**
3. Click **Add new**
4. Enter the **Client ID** from your service account JSON
5. OAuth Scopes: `https://www.googleapis.com/auth/gmail.send`
6. Click **Authorize**

### **Step 5: Install Dependencies**

```bash
npm install googleapis
npm install --save-dev @types/googleapis
```

### **Step 6: Add Environment Variables**

Add to `.env.local`:

```env
# Google Service Account
GOOGLE_SERVICE_ACCOUNT_EMAIL=skilltracker-email-service@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_IMPERSONATE_EMAIL=noreply@monks.com

# Site URL
NEXT_PUBLIC_SITE_URL=https://skilltracker.monks.com
```

---

## 📝 **Implementation Files**

I'll create the email service files for both options.

---

## ⚙️ **Configuration Steps**

### **For Development (Gmail SMTP):**
1. Use your personal Gmail or test account
2. Create app password
3. Add to `.env.local`
4. Test with small batches

### **For Production (Google Workspace):**
1. Use service account
2. Configure domain-wide delegation
3. Use `noreply@monks.com` as sender
4. Test thoroughly before bulk sends

---

## 🧪 **Testing**

After configuration, test with:

1. **Individual email:**
   - Go to Team Compliance
   - Click mail icon next to one user
   - Confirm and send
   - Check recipient's inbox

2. **Bulk email:**
   - Start with 2-3 test users
   - Verify all receive emails
   - Check spam folders
   - Verify links work

---

## ⚠️ **Important Notes**

### **Gmail Sending Limits:**

**Personal Gmail:**
- 500 emails/day
- 100 recipients per email

**Google Workspace:**
- 2,000 emails/day (per user)
- 10,000 recipients per email (with domain-wide delegation)

### **Best Practices:**

1. **Use noreply@monks.com** as sender
2. **Add SPF/DKIM records** for better deliverability
3. **Monitor bounce rates**
4. **Respect opt-outs**
5. **Test with small batches first**

### **Spam Prevention:**

1. Ensure proper SPF/DKIM/DMARC records
2. Use professional email content
3. Include unsubscribe option (if needed)
4. Don't send too frequently
5. Monitor spam complaints

---

## 🔍 **Troubleshooting**

### **Emails not sending:**
- Check app password is correct
- Verify 2FA is enabled
- Check Gmail SMTP is not blocked
- Review error logs

### **Emails going to spam:**
- Add SPF record for your domain
- Configure DKIM signing
- Use consistent sender address
- Improve email content quality

### **Rate limiting:**
- Implement retry logic
- Add delays between sends
- Use batch processing
- Monitor daily limits

---

## 📚 **Next Steps**

1. Choose your option (SMTP for dev, Service Account for prod)
2. Follow the setup steps
3. Configure environment variables
4. Test with individual email
5. Test with small bulk send
6. Deploy to production

---

**Ready to implement? Let me know which option you prefer!**
