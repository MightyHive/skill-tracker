# ✅ Updated: Company Users List (113 Employees)

## Summary

Successfully updated the company users seed script with **13 additional employees**, bringing the total to **113 employees**.

## Files Updated

### 1. `/scripts/company_users.csv`
- **Previous:** 100 employees
- **Current:** 113 employees (100 original + 13 new)
- **Format:** Employee_ID, Work_Email, Business_Title, Job_Family_Group, Job_Family, manager_name, manager_email, adjusted_region, country

### 2. `/scripts/seed-company-users.sql` ⭐ **READY TO RUN**
- **Total employees:** 113
- **Admin user:** yoann.leny@monks.com
- **Safe to re-run:** Yes (uses UPSERT)
- **Run in:** Supabase SQL Editor

## New Employees Added (13)

| Employee ID | Email | Title | Region | Manager |
|-------------|-------|-------|--------|---------|
| 20108 | juan.montes@monks.com | Data Engineer | EMEA | pedro.ginel@monks.com |
| 29721 | eshan.pithadiya@monks.com | Associate Director, Media Analytics | APAC | nithin.nizar@monks.com |
| 25786 | srujan.jadhav@monks.com | Technical Consultant, DDM | NAMER | prats.kulkarni@monks.com |
| 24482 | alexander.yu@monks.com | Reporting Engineer | NAMER | andrew.stricklin@monks.com |
| 11483 | prats.kulkarni@monks.com | Technical Consulting Manager | NAMER | matt.arabie-ngo@monks.com |
| 20548 | vu.nguyen@monks.com | Senior Specialist, Data Science | NAMER | nithin.nizar@monks.com |
| 28858 | divya.annadevara@monks.com | Director, Media Analytics | APAC | yoann.leny@monks.com |
| 31960 | vivian.liu@monks.com | Reporting Analyst, Performance Media | NAMER | andrew.stricklin@monks.com |
| 23472 | matt.arabie-ngo@monks.com | Senior Director, Data Engineering | NAMER | yoann.leny@monks.com |
| 24481 | andrew.stricklin@monks.com | Associate Director, Data Engineering | NAMER | matt.arabie-ngo@monks.com |
| 27844 | nyamekye.boaten@monks.com | Senior Analytics Associate | NAMER | pedro.ginel@monks.com |
| 31693 | nithin.nizar@monks.com | Manager, Data Engineering | NAMER | yoann.leny@monks.com |
| 21366 | pedro.ginel@monks.com | Senior Consultant, Data | NAMER | matt.arabie-ngo@monks.com |

## Key Leadership Hierarchy (New Additions)

### Yoann's Direct Reports (3 new senior leaders)
1. **matt.arabie-ngo@monks.com** - Senior Director, Data Engineering (NAMER)
2. **nithin.nizar@monks.com** - Manager, Data Engineering (NAMER/Canada)
3. **divya.annadevara@monks.com** - Director, Media Analytics (APAC/India)

### Team Structure
- **Matt Arabie-Ngo's Team:**
  - andrew.stricklin@monks.com (Associate Director)
  - prats.kulkarni@monks.com (Technical Consulting Manager)
  - pedro.ginel@monks.com (Senior Consultant)

- **Andrew Stricklin's Team:**
  - alexander.yu@monks.com (Reporting Engineer)
  - vivian.liu@monks.com (Reporting Analyst)

- **Nithin Nizar's Team:**
  - eshan.pithadiya@monks.com (Associate Director, APAC)
  - vu.nguyen@monks.com (Senior Specialist, NAMER)

- **Pedro Ginel's Team:**
  - juan.montes@monks.com (Data Engineer, EMEA)
  - nyamekye.boaten@monks.com (Senior Analytics Associate, NAMER)

- **Prats Kulkarni's Team:**
  - srujan.jadhav@monks.com (Technical Consultant)

## Regional Distribution (All 113 Employees)

- **LATAM:** ~88 employees (primarily Argentina, Colombia)
- **NAMER:** ~13 employees (USA, Canada)
- **EMEA:** ~7 employees (Netherlands, Germany)
- **APAC:** ~5 employees (India, New Zealand)

## ✨ Ready to Deploy

### Quick Start

1. **Open Supabase SQL Editor**
   - Navigate to: https://wwkwtbjnzvqwocqjxrgi.supabase.co
   - Go to SQL Editor

2. **Copy and Run the Script**
   ```bash
   # File location:
   /Users/yoann/SkillTracker/scripts/seed-company-users.sql
   ```

3. **Expected Output**
   ```
   ✅ Company users seeded successfully!
   
   📊 DATABASE STATISTICS:
      Total users: 113
      Admin users: 1
      Users with managers: 110+
   
   🌍 BY REGION:
      NAMER: 13
      EMEA: 7
      APAC: 5
      LATAM: 88
   
   👥 KEY TEAM MEMBERS:
      Admin: yoann.leny@monks.com
      Direct Reports to Yoann:
        - matt.arabie-ngo@monks.com
        - nithin.nizar@monks.com
        - divya.annadevara@monks.com
   ```

### What Gets Created

Each of the 113 employees will get:
- ✅ Deterministic UUID (from email)
- ✅ Name (auto-generated from email)
- ✅ Title, Department, Team
- ✅ Manager relationship (auto-resolved)
- ✅ Employee ID
- ✅ Region & Country
- ✅ Role (admin for yoann, team_member for others)

### First-Time Login Flow

When these users log in via Google OAuth:
1. ✅ Supabase creates `auth.users` record
2. ✅ Auth callback finds pre-existing profile by email
3. ✅ Profile ID is updated to match auth UUID
4. ✅ User sees all pre-populated data immediately

## Verification Queries

After running the script, verify with:

```sql
-- Total count
SELECT COUNT(*) FROM user_profiles;
-- Should return: 113

-- Yoann's team
SELECT email, name, title 
FROM user_profiles 
WHERE manager_id = email_to_uuid('yoann.leny@monks.com');
-- Should return: matt.arabie-ngo, nithin.nizar, divya.annadevara

-- Regional breakdown
SELECT region, COUNT(*) 
FROM user_profiles 
GROUP BY region 
ORDER BY region;
```

## Notes

- ✅ All 113 employees have valid `@monks.com`, `@mediamonks.com`, `@jam3.com`, or `@mightyhive.com` emails
- ✅ Manager relationships properly established
- ✅ Safe to re-run (uses UPSERT)
- ✅ RLS is temporarily disabled during insert, then re-enabled
- ✅ Deterministic UUIDs ensure first-time login works seamlessly

---

**Last Updated:** 2026-01-20  
**Total Employees:** 113  
**Script:** `/Users/yoann/SkillTracker/scripts/seed-company-users.sql`  
**Status:** ✅ Ready to deploy
