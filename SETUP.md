# Next.js Skills Tracker - Setup Guide

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

> **Note**: If you encounter SSL certificate errors, you may need to configure npm:
> ```bash
> npm config set strict-ssl false
> ```

### 2. Set Up Environment Variables

Copy the example file and fill in your credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your actual values:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret-here

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=run-this-command-to-generate: openssl rand -base64 32

# Domain Restriction
ALLOWED_EMAIL_DOMAIN=monks.com
```

### 3. Configure Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create a new OAuth 2.0 Client ID
3. Set **Authorized redirect URIs**:
   ```
   http://localhost:3000/api/auth/callback/google
   ```
4. Copy the Client ID and Client Secret to `.env.local`

### 4. Set Up Supabase Database

You need to create a `user_profiles` table in Supabase:

```sql
CREATE TABLE user_profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'team_member',
  title TEXT,
  team TEXT,
  department TEXT,
  profile_completeness INTEGER DEFAULT 20,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on email for faster lookups
CREATE INDEX idx_user_profiles_email ON user_profiles(email);
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ✅ Testing the Setup

### Authentication Flow

1. Visit `http://localhost:3000`
2. You should be redirected to `/login`
3. Click "Sign in with Google"
4. Sign in with a `@monks.com` email address
5. You should be redirected to the home dashboard

### Verify Role Assignment

- If you logged in as `yoann.leny@monks.com`, you should see the **Admin** tab
- Other `@monks.com` users will see all tabs except Admin
- Non-`@monks.com` users will be rejected

### Test Dashboard

- Home page should show KPI cards (may show 0 if no data yet)
- Click "Complete missing skills" → should navigate to `/skills?filter=not-informed`
- Navigation tabs should highlight the active page

---

## 🔧 Troubleshooting

### "provider is not enabled"

→ Make sure Google OAuth is configured in your Supabase project:
1. Go to Supabase Dashboard → Authentication → Providers
2. Enable "Google" provider
3. Add your Client ID and Client Secret

### "redirect_uri_mismatch"

→ Check that the redirect URI in Google Console matches exactly:
```
http://localhost:3000/api/auth/callback/google
```

### "NEXTAUTH_SECRET is not set"

→ Generate a secret:
```bash
openssl rand -base64 32
```
Add it to `.env.local` as `NEXTAUTH_SECRET`

### Database Connection Errors

→ Verify your Supabase credentials:
1. Go to Supabase Dashboard → Settings → API
2. Copy the Project URL and anon key
3. Make sure they match your `.env.local`

---

## 📁 Project Structure

```
/app/
├── (dashboard)/          # Protected dashboard routes
│   ├── layout.tsx        # Dashboard layout with nav
│   └── page.tsx          # Home dashboard
├── api/
│   └── auth/
│       └── [...nextauth]/
│           └── route.ts  # NextAuth configuration
├── login/
│   └── page.tsx          # Login page
├── layout.tsx            # Root layout
├── providers.tsx         # Client providers
└── globals.css           # Global styles

/components/
├── dashboard/
│   └── DashboardNav.tsx  # Navigation component
├── home/
│   └── HomeClient.tsx    # Home dashboard client
└── ui/                   # 46 Radix UI components

/lib/
├── supabase.ts           # Supabase client utilities
└── utils.ts              # Helper functions
```

---

## 🎯 What's Working

- ✅ Google OAuth authentication
- ✅ Domain restriction (@monks.com only)
- ✅ Auto-role assignment (admin for yoann.leny@monks.com)
- ✅ Route protection (middleware)
- ✅ Home dashboard with KPI cards
- ✅ Navigation with role-based menu items
- ✅ "Not Informed" filter navigation

---

## 🚧 What's Next

The following pages still need to be implemented:

1. **Skills Page** (`/skills`)
   - Skill catalog with filtering
   - Proficiency rating (1-5 stars)
   - Autosave functionality
   - "Want to Learn" toggle

2. **Certifications Page** (`/certifications`)
   - Certification management
   - File upload (PDF/images)
   - Expiry date tracking

3. **Profile Page** (`/profile`)
   - User profile editing
   - Profile completeness tracking

4. **Analytics Page** (`/analytics`)
   - Team skills overview
   - Skill gap analysis

5. **Find People Page** (`/find-people`)
   - Search by skills
   - Filter by proficiency

6. **Admin Page** (`/admin`)
   - Initialize default skills
   - CSV import for bulk skills

---

## 📚 Documentation

- [Implementation Plan](file:///Users/yoann/.gemini/antigravity/brain/3a77105c-9ae9-4756-9532-bb12592000f3/implementation_plan.md)
- [Task Checklist](file:///Users/yoann/.gemini/antigravity/brain/3a77105c-9ae9-4756-9532-bb12592000f3/task.md)
- [Progress Walkthrough](file:///Users/yoann/.gemini/antigravity/brain/3a77105c-9ae9-4756-9532-bb12592000f3/walkthrough.md)

---

## 🤝 Need Help?

If you encounter any issues:

1. Check the [Walkthrough](file:///Users/yoann/.gemini/antigravity/brain/3a77105c-9ae9-4756-9532-bb12592000f3/walkthrough.md) for detailed technical information
2. Review the [Implementation Plan](file:///Users/yoann/.gemini/antigravity/brain/3a77105c-9ae9-4756-9532-bb12592000f3/implementation_plan.md) for architecture details
3. Check the browser console for error messages
4. Verify all environment variables are set correctly
