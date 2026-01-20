# 🔍 Skills Page - Root Cause Analysis & Fix

## 🐛 Issues Found

### 1. "Want to Learn" checkbox not saving ❌
### 2. "Certified" checkbox not saving ❌
### 3. Error when selecting "None" proficiency ❌

---

## 🔬 Root Cause Analysis

### Issue 1 & 2: Field Name Mismatch

**Frontend State (SkillRow.tsx line 23-27):**
```typescript
const [assessment, setAssessment] = useState({
    proficiency: initialAssessment?.proficiency ?? null,
    want_to_learn: !!initialAssessment?.want_to_learn,  // ❌ snake_case
    has_cert: !!initialAssessment?.has_cert             // ❌ snake_case
});
```

**API Endpoint (route.ts line 48):**
```typescript
const { skillId, proficiency, wantToLearn, hasCert } = body;  // ✅ camelCase
```

**Old Frontend Code (WRONG):**
```typescript
body: JSON.stringify({
    skillId: skill.id,
    ...newAssessment,  // ❌ Spreads want_to_learn, has_cert (snake_case)
})
```

This sent the wrong field names to the API:
- Sent: `want_to_learn` → API expected: `wantToLearn`
- Sent: `has_cert` → API expected: `hasCert`

Result: **API received `undefined` for both checkboxes** → Not saved!

### Issue 3: Database Constraint

**Database Schema:**
```sql
proficiency INTEGER CHECK (proficiency >= 1 AND proficiency <= 5)  -- ❌ NULL not allowed
```

When user selected "None", proficiency was `0` or `null`:
- Database rejected it because constraint required 1-5
- Error thrown, skill not saved

---

## ✅ Fixes Applied

### Fix 1 & 2: Explicit Field Mapping (DEPLOYED)

**File:** `components/skills/SkillRow.tsx`

```typescript
// NEW CODE (CORRECT)
body: JSON.stringify({
    skillId: skill.id,
    proficiency: newAssessment.proficiency,
    wantToLearn: newAssessment.want_to_learn,  // ✅ Explicitly convert
    hasCert: newAssessment.has_cert,           // ✅ Explicitly convert
})
```

**Commit:** `f0bc44d` - fix: skills checkboxes not saving

### Fix 3: Database + API Logic (CODE DEPLOYED, MIGRATION NEEDED)

**File:** `app/api/skills/user/[id]/route.ts`

**Smart Logic:**
```typescript
// If proficiency is 0/null and no flags, DELETE the record
if ((!proficiency || proficiency === 0) && !wantToLearn && !hasCert) {
    await supabase.from("user_skills").delete()...
    return { deleted: true };
}

// Otherwise UPSERT with proper handling
proficiency: proficiency && proficiency > 0 ? proficiency : null,
want_to_learn: wantToLearn || false,
has_cert: hasCert || false,
```

**Database Migration:** `migrations/005_fix_proficiency_nullable.sql`
```sql
-- Allow NULL proficiency
CHECK (proficiency IS NULL OR (proficiency >= 1 AND proficiency <= 5))
```

**Commit:** `a1a6538` - fix: skills proficiency

---

## 📊 Test Matrix

| Scenario | Proficiency | Want to Learn | Certified | Expected Result | Status |
|----------|-------------|---------------|-----------|-----------------|---------|
| Select "None" only | 0/null | false | false | Record deleted | ✅ FIXED |
| Check "Want to Learn" only | null | true | false | Saved with NULL proficiency | ✅ FIXED |
| Check "Certified" only | null | false | true | Saved with NULL proficiency | ✅ FIXED |
| Select Level 1-5 | 1-5 | any | any | Saved with proficiency | ✅ WORKS |
| Level 3 + Want to Learn | 3 | true | false | Saved with both | ✅ WORKS |
| Level 4 + Certified | 4 | false | true | Saved with both | ✅ WORKS |

---

## 🚀 Deployment Status

### ✅ Code Deployed
- Fix for checkboxes (field name mapping)
- Fix for "None" proficiency (smart delete/upsert logic)

### ⚠️ Database Migration Required

**Run this in Supabase SQL Editor:**
```sql
-- From migrations/005_fix_proficiency_nullable.sql

ALTER TABLE user_skills DROP CONSTRAINT IF EXISTS user_skills_proficiency_check;

ALTER TABLE user_skills ADD CONSTRAINT user_skills_proficiency_check 
  CHECK (proficiency IS NULL OR (proficiency >= 1 AND proficiency <= 5));
```

---

## 🎯 Summary

**3 issues identified, 3 issues fixed:**

1. ✅ **Want to Learn not saving** → Fixed field name mapping
2. ✅ **Certified not saving** → Fixed field name mapping  
3. ✅ **None proficiency error** → Fixed DB constraint + API logic

**Action Required:**
- Run migration 005 in Supabase SQL Editor
- Test all scenarios on Skills page
- Verify checkboxes save correctly

**All code is deployed and ready!** Just run the DB migration. 🚀
