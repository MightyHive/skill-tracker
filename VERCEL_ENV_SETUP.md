# 🚀 Vercel Environment Variables Setup

## ✅ **Good News!**

The email configuration **IS WORKING** when tested locally! 

**Test Result:**
```
✅ Email sent successfully
Message ID: 012dc559-507d-17ef-3863-fc9f32b447cd@monks.com
From: yoann.leny@monks.com
To: yoann.leny@monks.com
```

**Check your inbox now!** The test email should be there (or in spam).

---

## ⚠️ **The Issue**

When using **Vercel** for development/deployment, `.env.local` files are **NOT automatically loaded**. You need to add environment variables through the Vercel dashboard or CLI.

---

## 🔧 **Solution: Add Environment Variables to Vercel**

### **Option 1: Vercel Dashboard (Recommended)**

1. **Go to your Vercel project:**
   - Visit: https://vercel.com/dashboard
   - Select your **Skill Tracker** project

2. **Navigate to Settings:**
   - Click **Settings** tab
   - Click **Environment Variables** in the left sidebar

3. **Add these variables:**

   **Variable 1:**
   - **Name:** `GMAIL_USER`
   - **Value:** `yoann.leny@monks.com`
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development

   **Variable 2:**
   - **Name:** `GMAIL_APP_PASSWORD`
   - **Value:** `jabbdbyeufgnilaj`
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development

   **Variable 3:**
   - **Name:** `NEXT_PUBLIC_SITE_URL`
   - **Value:** `https://your-app.vercel.app` (or your custom domain)
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development

4. **Save and Redeploy:**
   - Click **Save** for each variable
   - Vercel will prompt you to redeploy
   - Click **Redeploy** to apply the changes

---

### **Option 2: Vercel CLI**

If you prefer the command line:

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Link your project:**
   ```bash
   vercel link
   ```

3. **Add environment variables:**
   ```bash
   vercel env add GMAIL_USER
   # When prompted, enter: yoann.leny@monks.com
   # Select: Production, Preview, Development

   vercel env add GMAIL_APP_PASSWORD
   # When prompted, enter: jabbdbyeufgnilaj
   # Select: Production, Preview, Development

   vercel env add NEXT_PUBLIC_SITE_URL
   # When prompted, enter: https://your-app.vercel.app
   # Select: Production, Preview, Development
   ```

4. **Pull environment variables locally (optional):**
   ```bash
   vercel env pull .env.local
   ```

5. **Redeploy:**
   ```bash
   vercel --prod
   ```

---

## 🏠 **For Local Development with Vercel**

If you're using `vercel dev` instead of `npm run dev`:

### **Option A: Use vercel dev (loads Vercel env vars)**
```bash
vercel dev
```
This will automatically load environment variables from Vercel.

### **Option B: Use npm run dev (loads .env.local)**
```bash
npm run dev
```
This will load your local `.env.local` file (which already works!).

---

## 🧪 **Testing**

### **Test Locally (Already Working!):**
```bash
npm run dev
# OR
vercel dev
```

Then:
1. Go to http://localhost:3000/cockpit
2. Click 📧 mail icon
3. Send test reminder
4. Check your inbox!

### **Test on Vercel:**
After adding environment variables:
1. Wait for deployment to complete
2. Visit your Vercel URL
3. Go to Team Compliance page
4. Send test reminder
5. Check inbox!

---

## 📋 **Environment Variables Checklist**

Make sure these are set in **Vercel Dashboard**:

- [ ] `GMAIL_USER` = `yoann.leny@monks.com`
- [ ] `GMAIL_APP_PASSWORD` = `jabbdbyeufgnilaj`
- [ ] `NEXT_PUBLIC_SITE_URL` = Your Vercel URL
- [ ] All three selected for: Production, Preview, Development
- [ ] Redeployed after adding variables

---

## 🔍 **Verify Environment Variables**

### **In Vercel Dashboard:**
1. Go to Settings → Environment Variables
2. You should see all 3 variables listed
3. Each should show ✅ for all environments

### **In Your App:**
Create a test API route to check:

```typescript
// app/api/test-env/route.ts
export async function GET() {
    return Response.json({
        hasGmailUser: !!process.env.GMAIL_USER,
        hasGmailPassword: !!process.env.GMAIL_APP_PASSWORD,
        hasSiteUrl: !!process.env.NEXT_PUBLIC_SITE_URL,
        gmailUser: process.env.GMAIL_USER?.substring(0, 5) + '***', // Partial for security
    });
}
```

Then visit: `https://your-app.vercel.app/api/test-env`

---

## 🎯 **Quick Fix Steps**

1. **Add env vars to Vercel Dashboard** (5 minutes)
2. **Redeploy** (automatic or manual)
3. **Test** by sending yourself a reminder
4. **Check inbox** (and spam folder)

---

## 📧 **Your Test Email**

**Status:** ✅ Sent successfully from local machine!

**Details:**
- From: yoann.leny@monks.com
- To: yoann.leny@monks.com
- Subject: ⏰ TEST: Skills Assessment Reminder
- Message ID: 012dc559-507d-17ef-3863-fc9f32b447cd@monks.com

**Check your inbox now!** It should be there.

---

## 🔐 **Security Note**

**Never commit `.env.local` to git!** ✅ Already in `.gitignore`

For Vercel:
- Environment variables are encrypted
- Only accessible during build/runtime
- Not exposed in client-side code (except `NEXT_PUBLIC_*`)

---

## 🆘 **Still Not Working?**

If emails still don't send after adding to Vercel:

1. **Check Vercel deployment logs:**
   - Go to Deployments tab
   - Click latest deployment
   - Check Function Logs for errors

2. **Verify API route is being called:**
   - Check Network tab in browser DevTools
   - Look for `/api/send-reminder` request
   - Check response for errors

3. **Test the API directly:**
   ```bash
   curl -X POST https://your-app.vercel.app/api/send-reminder \
     -H "Content-Type: application/json" \
     -d '{"emails":["yoann.leny@monks.com"],"userName":"Test"}'
   ```

---

## ✅ **Summary**

**Local (npm run dev):** ✅ **WORKING** - Email sent successfully!

**Vercel:** ⚠️ **Needs env vars** - Add to Vercel Dashboard

**Next Step:** Add the 3 environment variables to Vercel Dashboard and redeploy!

---

**Your Gmail configuration is correct! Just need to add it to Vercel.** 🚀
