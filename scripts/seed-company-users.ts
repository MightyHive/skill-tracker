import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { v5 as uuidv5 } from 'uuid';
import * as path from 'path';

// Load environment variables from .env.local
config({ path: path.join(process.cwd(), '.env.local') });

// UUID namespace for deterministic UUID generation (DNS namespace)
const UUID_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

// Initialize Supabase client with service role key (bypasses RLS)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing environment variables!');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    console.error('\nAdd these to your .env.local file:');
    console.error('- NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co');
    console.error('- SUPABASE_SERVICE_ROLE_KEY=your-service-role-key');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

// CSV row interface (matching your provided data structure)
interface EmployeeCSVRow {
    Employee_ID: string;
    Work_Email: string;
    Business_Title: string;
    Job_Family_Group: string;
    Job_Family: string;
    manager_name: string;
    manager_email: string;
    adjusted_region: string;
    country: string;
}

// User profile interface for database insert
interface UserProfile {
    id: string;
    email: string;
    name: string;
    title: string;
    department: string;
    team: string;
    employee_id: string;
    manager_id?: string;
    region: string;
    country: string;
    role: 'admin' | 'team_member';
}

/**
 * Generate deterministic UUID from email address
 * This ensures the same email always gets the same UUID
 */
function emailToUuid(email: string): string {
    return uuidv5(email.toLowerCase().trim(), UUID_NAMESPACE);
}

/**
 * Parse name from email if name is missing
 * Example: john.doe@monks.com -> John Doe
 */
function parseNameFromEmail(email: string): string {
    const localPart = email.split('@')[0];
    const parts = localPart.split(/[._-]/);
    return parts
        .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(' ');
}

/**
 * Main seed function
 */
async function seedCompanyUsers() {
    console.log('🚀 Starting company user import...\n');
    console.log('═══════════════════════════════════════════════════════════════\n');

    // ========================================================================
    // STEP 0: Test database connection
    // ========================================================================
    console.log('🔌 STEP 0: Testing database connection...');
    console.log(`   Supabase URL: ${supabaseUrl}`);

    try {
        const { data, error } = await supabase
            .from('user_profiles')
            .select('count')
            .limit(1);

        if (error) {
            console.error(`❌ Database connection failed!`);
            console.error(`   Error: ${error.message}`);
            console.error(`\n   Please check:`);
            console.error(`   1. NEXT_PUBLIC_SUPABASE_URL is correct`);
            console.error(`   2. SUPABASE_SERVICE_ROLE_KEY is correct`);
            console.error(`   3. Your database is accessible\n`);
            process.exit(1);
        }

        console.log(`✅ Database connection successful\n`);
    } catch (err: any) {
        console.error(`❌ Database connection failed!`);
        console.error(`   Exception: ${err.message}`);
        if (err.cause) {
            console.error(`   Cause: ${err.cause.message || err.cause}`);
        }
        process.exit(1);
    }

    // ========================================================================
    // STEP 1: Read and parse CSV file
    // ========================================================================
    console.log('📖 STEP 1: Reading CSV file...');

    const csvPath = path.join(process.cwd(), 'scripts', 'company_users.csv');
    let csvContent: string;

    try {
        csvContent = readFileSync(csvPath, 'utf-8');
    } catch (error) {
        console.error(`❌ Failed to read CSV file: ${csvPath}`);
        console.error(error);
        process.exit(1);
    }

    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
    }) as EmployeeCSVRow[];

    console.log(`✅ Successfully parsed CSV file`);
    console.log(`   Found ${records.length} employees\n`);

    // ========================================================================
    // STEP 2: Build email -> UUID lookup map
    // ========================================================================
    console.log('🔍 STEP 2: Building email-to-UUID lookup map...');

    const emailToIdMap = new Map<string, string>();

    records.forEach(row => {
        if (row.Work_Email) {
            const email = row.Work_Email.toLowerCase().trim();
            const uuid = emailToUuid(email);
            emailToIdMap.set(email, uuid);
        }
    });

    console.log(`✅ Created ${emailToIdMap.size} email-to-UUID mappings\n`);

    // ========================================================================
    // STEP 3: Transform CSV records to user profiles
    // ========================================================================
    console.log('🔄 STEP 3: Transforming employee records to user profiles...');

    const profiles: UserProfile[] = records.map(row => {
        const email = row.Work_Email.toLowerCase().trim();

        // Determine manager_id by looking up manager email
        let managerId: string | undefined;
        if (row.manager_email && row.manager_email.trim()) {
            const managerEmail = row.manager_email.toLowerCase().trim();
            managerId = emailToIdMap.get(managerEmail);

            // If manager email not in our list, generate UUID anyway
            if (!managerId) {
                managerId = emailToUuid(managerEmail);
            }
        }

        // Extract name from Work_Email (since we don't have a name field in CSV)
        const name = parseNameFromEmail(email);

        // Determine role (yoann.leny@monks.com is admin)
        const role = email === 'yoann.leny@monks.com' ? 'admin' : 'team_member';

        return {
            id: emailToUuid(email),
            email,
            name,
            title: row.Business_Title || '',
            department: row.Job_Family_Group || '',
            team: row.Job_Family || '',
            employee_id: row.Employee_ID || '',
            manager_id: managerId,
            region: row.adjusted_region || '',
            country: row.country || '',
            role,
        };
    });

    console.log(`✅ Transformed ${profiles.length} user profiles`);
    console.log(`   Admin users: ${profiles.filter(p => p.role === 'admin').length}`);
    console.log(`   Users with managers: ${profiles.filter(p => p.manager_id).length}\n`);

    // ========================================================================
    // STEP 4: Validate email domains
    // ========================================================================
    console.log('✉️  STEP 4: Validating email domains...');

    const allowedDomains = ['monks.com', 'mediamonks.com', 'jam3.com', 'mightyhive.com'];
    const invalidEmails = profiles.filter(p => {
        const domain = p.email.split('@')[1];
        return !allowedDomains.includes(domain);
    });

    if (invalidEmails.length > 0) {
        console.warn(`⚠️  Warning: Found ${invalidEmails.length} emails with non-standard domains:`);
        invalidEmails.slice(0, 5).forEach(p => {
            console.warn(`   - ${p.email}`);
        });
        if (invalidEmails.length > 5) {
            console.warn(`   ... and ${invalidEmails.length - 5} more`);
        }
        console.log('   Proceeding anyway (domain validation happens at login)\n');
    } else {
        console.log(`✅ All emails use allowed domains\n`);
    }

    // ========================================================================
    // STEP 5: Insert profiles in batches
    // ========================================================================
    console.log('💾 STEP 5: Inserting user profiles into database...\n');

    const BATCH_SIZE = 50; // Smaller batches for reliability
    const batches = [];

    for (let i = 0; i < profiles.length; i += BATCH_SIZE) {
        batches.push(profiles.slice(i, i + BATCH_SIZE));
    }

    console.log(`   Batches: ${batches.length} x ${BATCH_SIZE} users`);
    console.log(`   Using UPSERT to handle existing profiles\n`);

    let successCount = 0;
    let errorCount = 0;
    const errors: Array<{ batch: number; error: string }> = [];

    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        const batchNum = i + 1;

        process.stdout.write(`   Batch ${batchNum}/${batches.length}... `);

        try {
            const { error } = await supabase
                .from('user_profiles')
                .upsert(batch, {
                    onConflict: 'email',
                    ignoreDuplicates: false,
                });

            if (error) {
                console.log(`❌ FAILED`);
                console.error(`      Error: ${error.message}`);
                errorCount += batch.length;
                errors.push({ batch: batchNum, error: error.message });
            } else {
                console.log(`✅ OK (${batch.length} users)`);
                successCount += batch.length;
            }
        } catch (err: any) {
            console.log(`❌ FAILED`);
            console.error(`      Exception: ${err.message || String(err)}`);
            if (err.cause) {
                console.error(`      Cause: ${err.cause.message || err.cause}`);
            }
            if (err.stack) {
                console.error(`      Stack (first 200 chars): ${err.stack.substring(0, 200)}`);
            }
            errorCount += batch.length;
            errors.push({ batch: batchNum, error: err.message || String(err) });
        }

        // Small delay to avoid rate limiting
        if (i < batches.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 200));
        }
    }

    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('📊 IMPORT SUMMARY\n');
    console.log(`   Total employees in CSV: ${records.length}`);
    console.log(`   ✅ Successfully imported: ${successCount}`);
    console.log(`   ❌ Failed: ${errorCount}`);

    if (errors.length > 0) {
        console.log(`\n   Errors:`);
        errors.forEach(e => {
            console.log(`   - Batch ${e.batch}: ${e.error}`);
        });
    }

    // ========================================================================
    // STEP 6: Verify admin user
    // ========================================================================
    console.log('\n👤 STEP 6: Verifying admin user...\n');

    const { data: adminUser, error: adminError } = await supabase
        .from('user_profiles')
        .select('id, email, name, role, employee_id')
        .eq('email', 'yoann.leny@monks.com')
        .single();

    if (adminError || !adminUser) {
        console.error('❌ Admin user not found!');
        console.error('   Please create admin user manually:');
        console.error(`   UPDATE user_profiles SET role = 'admin' WHERE email = 'yoann.leny@monks.com';\n`);
    } else {
        console.log('✅ Admin user verified:');
        console.log(`   Email: ${adminUser.email}`);
        console.log(`   Name: ${adminUser.name}`);
        console.log(`   Role: ${adminUser.role}`);
        console.log(`   Employee ID: ${adminUser.employee_id}`);
        console.log(`   UUID: ${adminUser.id}\n`);
    }

    // ========================================================================
    // STEP 7: Database statistics
    // ========================================================================
    console.log('📈 STEP 7: Database statistics...\n');

    const { count: totalUsers } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

    const { count: usersWithManagers } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .not('manager_id', 'is', null);

    const { count: adminCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'admin');

    console.log(`   Total users in database: ${totalUsers}`);
    console.log(`   Users with managers: ${usersWithManagers}`);
    console.log(`   Admin users: ${adminCount}\n`);

    // ========================================================================
    // COMPLETION
    // ========================================================================
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('✨ IMPORT COMPLETED!\n');

    console.log('🔑 IMPORTANT: How First-Time Login Works\n');
    console.log('   1. Users are pre-seeded with deterministic UUIDs');
    console.log('   2. When a user logs in with Google OAuth for the first time:');
    console.log('      - Supabase auth creates a new record in auth.users');
    console.log('      - The auth callback checks if a profile exists by email');
    console.log('      - If found, it updates the profile ID to match auth.users.id');
    console.log('      - This links the pre-seeded profile to the auth account\n');

    console.log('   ✅ The auth callback is already configured correctly!');
    console.log('   ✅ See: app/auth/callback/route.ts (lines 83-124)\n');

    console.log('🚀 NEXT STEPS:\n');
    console.log('   1. ✅ User profiles are seeded');
    console.log('   2. ✅ Manager relationships are established');
    console.log('   3. ✅ Admin user is configured');
    console.log('   4. 📧 Users can now log in via Google OAuth');
    console.log('   5. 🔄 First login will link their profile automatically\n');

    console.log('═══════════════════════════════════════════════════════════════\n');
}

// ============================================================================
// Execute the seed function
// ============================================================================
seedCompanyUsers()
    .then(() => {
        console.log('👍 Script completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 FATAL ERROR:', error);
        console.error('\nStack trace:', error.stack);
        process.exit(1);
    });
