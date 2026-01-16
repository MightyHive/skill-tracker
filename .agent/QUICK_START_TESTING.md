# 🚀 Quick Start: Local Testing Environment

**5-Minute Setup Guide**

---

## Step 1: Start Your Server (30 seconds)

```bash
npm run dev
```

You'll see enhanced logs like:
```
🔐 [MIDDLEWARE] Request to: /
🔐 [MIDDLEWARE] 📖 Reading 0 cookies
🔐 [MIDDLEWARE] ❌ No user session found
```

---

## Step 2: See Available Test Users (30 seconds)

Open your browser to:
```
http://localhost:3000/api/test/login
```

You'll see a JSON response with all available users and ready-to-use curl commands!

---

## Step 3: Login as Any User (1 minute)

Copy one of the curl commands from the response, or create your own:

```bash
# Login as first user
curl -X POST http://localhost:3000/api/test/login \
  -H "Content-Type: application/json" \
  -d '{"employee_id":"YOUR_EMP_ID"}'

# OR login by email
curl -X POST http://localhost:3000/api/test/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@monks.com"}'
```

---

## Step 4: See the Magic (1 minute)

1. **Refresh your browser** at `http://localhost:3000`
2. **You're now logged in** as that user!
3. **Check the debug bar** at the bottom of the screen
4. **Click to expand** and see full session details

---

## Step 5: Switch Users (30 seconds each)

Want to test as a different user?

```bash
# Logout current user
curl -X DELETE http://localhost:3000/api/test/login

# Login as different user  
curl -X POST http://localhost:3000/api/test/login \
  -H "Content-Type: application/json" \
  -d '{"employee_id":"DIFFERENT_EMP_ID"}'

# Refresh browser
```

Done! You're now the other user.

---

## Step 6: Verify Security (30 seconds)

Check your RLS policies are correct:

```bash
npm run verify-rls
```

You'll get a full security report!

---

## 🎯 Most Common Use Cases

### Test Admin Features:
```bash
# Login as admin
curl -X POST http://localhost:3000/api/test/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@monks.com"}'
```

### Test Manager Features:
```bash
# Login as manager  
curl -X POST http://localhost:3000/api/test/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@monks.com"}'
```

### Test Regular User:
```bash
# Login as team member
curl -X POST http://localhost:3000/api/test/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@monks.com"}'
```

---

##💡 Pro Tips

**Tip 1**: Watch your terminal - it shows all auth decisions in real-time!

**Tip 2**: Debug bar shows user ID - copy it for database queries

**Tip 3**: All tools auto-disable in production - safe to deploy!

**Tip 4**: Create shell aliases for your most-used test accounts

---

## 🐛 Debugging Workflow

When something doesn't work:

1. **Check middleware logs** in terminal
2. **Expand debug bar** - see cookies & session
3. **Copy user ID** from debug bar
4. **Query database** to verify data
5. **Run `npm run verify-rls`** to check security
6. **Check browser console** for client errors

---

## ✅ You're Ready!

You now have:
- ✅ Instant user switching
- ✅ Real-time session inspection
- ✅ Detailed auth logging
- ✅ Security verification

**Go build something awesome!** 🚀

---

**Full docs**: `.agent/phase3-complete.md`
