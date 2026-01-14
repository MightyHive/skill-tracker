# OneLogin SSO Configuration Guide

## Overview
This guide provides step-by-step instructions for configuring OneLogin SAML SSO in Supabase for the Skills Tracker application.

---

## Prerequisites

- ✅ Supabase Pro plan or higher (required for SAML SSO)
- ✅ OneLogin admin access
- ✅ Your Supabase project reference: `wwkwtbjnzvqwocqjxrgi`

---

## Step 1: Configure OneLogin SAML Application

### 1.1 Create SAML App in OneLogin

1. Log into **OneLogin Admin Portal**
2. Navigate to **Applications** → **Applications**
3. Click **Add App**
4. Search for **"SAML Custom Connector (Advanced)"**
5. Select it and click **Save**

### 1.2 Configure Application Settings

**Display Tab:**
- **Display Name**: `Skills Tracker`
- **Description**: `Skills & Certifications Tracker for Monks`
- **Icon**: (Optional) Upload company logo

### 1.3 Configure SAML Settings

**Configuration Tab:**

| Field | Value |
|-------|-------|
| **Audience (EntityID)** | `https://wwkwtbjnzvqwocqjxrgi.supabase.co/auth/v1/sso/saml/metadata` |
| **Recipient** | `https://wwkwtbjnzvqwocqjxrgi.supabase.co/auth/v1/sso/saml/acs` |
| **ACS (Consumer) URL** | `https://wwkwtbjnzvqwocqjxrgi.supabase.co/auth/v1/sso/saml/acs` |
| **ACS (Consumer) URL Validator** | `^https://wwkwtbjnzvqwocqjxrgi\.supabase\.co/auth/v1/sso/saml/acs$` |
| **SAML signature element** | Response |
| **SAML initiator** | Service Provider |

### 1.4 Configure Parameters (Attribute Mapping)

**Parameters Tab:**

| Field name | Value |
|------------|-------|
| **email** | Email |
| **firstName** | First Name |
| **lastName** | Last Name |

**Flags:**
- ✅ Include in SAML assertion

### 1.5 Get Metadata

**SSO Tab:**

1. Scroll to **SAML 2.0 Endpoint (HTTP)**
2. Copy the **Issuer URL** (you'll need this for Supabase)
3. Download the **X.509 Certificate** or copy the **Metadata URL**

**Example Metadata URL:**
```
https://monks.onelogin.com/saml/metadata/<app-id>
```

---

## Step 2: Configure Supabase SAML SSO

### 2.1 Access Supabase Dashboard

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Select your project: `wwkwtbjnzvqwocqjxrgi`
3. Navigate to **Authentication** → **Providers** → **SAML 2.0**

### 2.2 Enable SAML SSO

1. Click **Enable SAML 2.0**
2. Fill in the configuration:

| Field | Value |
|-------|-------|
| **Enabled** | ✅ Yes |
| **Metadata URL** | Paste OneLogin metadata URL |
| **Attribute Mapping** | See below |

**Attribute Mapping (JSON):**
```json
{
  "keys": {
    "email": {
      "name": "email"
    },
    "name": {
      "names": ["firstName", "lastName"],
      "join": " "
    }
  }
}
```

### 2.3 Configure Domain

**Add your OneLogin domain:**
- Domain: `monks.onelogin.com`

This allows users to sign in using the domain-based SSO flow.

### 2.4 Save Configuration

1. Click **Save**
2. Note the **SSO Provider ID** (you may need this for debugging)

---

## Step 3: Test SSO Flow

### 3.1 Test from Login Page

1. Navigate to `http://localhost:3000/login`
2. Click **"Sign in with OneLogin"**
3. You should be redirected to OneLogin login page
4. Enter your OneLogin credentials
5. After successful authentication, you should be redirected back to the app

### 3.2 Verify Auto-Provisioning

1. Check the `user_profiles` table in Supabase
2. Verify a new user record was created with:
   - Email from OneLogin
   - Name from OneLogin (firstName + lastName)
   - Default role: `team_member`

---

## Troubleshooting

### Issue: "Invalid SAML Response"

**Cause**: Metadata configuration mismatch

**Solution**:
1. Verify the Audience and ACS URLs match exactly
2. Re-download the metadata from OneLogin
3. Update Supabase configuration

### Issue: "User not created"

**Cause**: Auto-provisioning not enabled or attribute mapping incorrect

**Solution**:
1. Check Supabase SAML settings
2. Verify attribute mapping includes `email` and `name`
3. Check OneLogin parameters are marked "Include in SAML assertion"

### Issue: "Domain not allowed"

**Cause**: Email domain restriction

**Solution**:
1. Verify the user's email is `@monks.com`
2. Check the `ALLOWED_EMAIL_DOMAIN` environment variable
3. Verify the domain restriction logic in middleware

---

## Security Considerations

1. **HTTPS Required**: SAML SSO requires HTTPS in production
2. **Certificate Validation**: Ensure OneLogin certificate is valid
3. **Session Management**: Supabase handles session tokens securely
4. **Logout**: Implement proper logout flow to clear both app and OneLogin sessions

---

## Production Deployment

### Custom Domain (Recommended)

For production, use a custom domain:

1. Configure custom domain in Supabase
2. Update OneLogin SAML URLs to use custom domain
3. Update `NEXT_PUBLIC_SUPABASE_URL` environment variable

**Example:**
```
https://skills.monks.com/auth/v1/sso/saml/acs
```

---

## Support

For issues with:
- **OneLogin Configuration**: Contact OneLogin support or your IT admin
- **Supabase SAML SSO**: Check [Supabase SAML docs](https://supabase.com/docs/guides/auth/sso/auth-sso-saml)
- **Application Code**: Review this guide and implementation plan

---

## Summary

Once configured, users can sign in using either:
1. **OneLogin SSO** (primary, recommended for Monks employees)
2. **Google OAuth** (fallback, existing method)

Both methods auto-provision users and enforce the `@monks.com` domain restriction.
