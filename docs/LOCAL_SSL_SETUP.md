# Local Development SSL Certificate Setup

## Issue
After removing the insecure `NODE_TLS_REJECT_UNAUTHORIZED` bypass, you may encounter SSL certificate errors when building locally, particularly with Google Fonts.

```
FetchError: unable to get local issuer certificate
```

This is **expected behavior** and indicates proper SSL validation is now enforced.

## Solutions

### Option 1: Use Local Fonts (Recommended for Development)

Temporarily use local font fallbacks for development:

```typescript
// app/layout.tsx
// Comment out Google Fonts import during local development
// import { Inter } from "next/font/google";

// Use system fonts instead
const inter = { 
  variable: '--font-inter',
  className: 'font-sans' 
};

// Or just use CSS:
// font-family: system-ui, -apple-system, sans-serif;
```

### Option 2: Install System Certificates (macOS)

```bash
# Install mkcert for local certificate management
brew install mkcert nss
mkcert -install

# Trust system certificates
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain /path/to/cert.pem
```

### Option 3: Update Node.js Certificates

```bash
# Update to latest Node.js (includes updated certificates)
nvm install --lts
nvm use --lts

# Or update npm
npm install -g npm@latest
```

### Option 4: Use Vercel for Builds

The best solution is to let Vercel handle production builds:

```bash
# Development (use local fonts or system certs)
npm run dev

# Production builds happen on Vercel
git push origin main  # Vercel builds automatically
```

Vercel's build environment has proper SSL certificates, so this issue only affects local builds.

## What Changed

**Before (Insecure)**:
```javascript
// next.config.mjs
if (process.env.NODE_ENV === 'development') {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // DANGEROUS!
}
```

**After (Secure)**:
```javascript
// next.config.mjs
// No TLS bypass - proper validation enforced
```

## Why This Change Was Necessary

1. **Security**: Bypassing TLS validation allows man-in-the-middle attacks
2. **Production Parity**: Development should match production behavior
3. **Best Practice**: Never disable security features, even in development
4. **Certificate Trust**: The root issue is local certificate configuration

## Recommended Approach

1. **For local development**: Use Option 1 (local fonts) or run `npm run dev` (doesn't need build)
2. **For production builds**: Use Vercel (automatic)
3. **For local builds**: Use Option 2 or 3 to fix certificates properly

## Testing Your Setup

```bash
# Test if SSL certificates are working
curl https://fonts.googleapis.com/css2?family=Inter:wght@100..900

# If this works, your certificates are fine
# If it fails with SSL error, follow options above
```

## Production Impact

✅ **Zero impact on production**

- Vercel has proper SSL certificates
- Production builds will work correctly
- Only affects local development builds

## Need Help?

This is a local development environment issue, not a code issue. The security improvement was necessary and correct.

**Quick Fix for Now**:
```bash
# Just use dev mode (doesn't require build)
npm run dev
```

This works fine because Next.js dev server doesn't need to fetch Google Fonts at build time.
