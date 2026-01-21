import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { v5 as uuidv5 } from 'uuid';

// UUID namespace for deterministic UUID generation (DNS namespace)
const UUID_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

// Initialize Supabase client with service role key
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing environment variables!');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface EmployeeRow {
    Employee_ID: string;
    Employee_Email: string;
    Employee_Name: string;
    Employee_Title: string;
    Department: string;
    Team: string;
    Manager_Email: string;
    Region: string;
    Country: string;
}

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
    role: 'admin' | 'user';
}

// Generate deterministic UUID from email
function emailToUuid(email: string): string {
    return uuidv5(email.toLowerCase().trim(), UUID_NAMESPACE);
}

// Parse name from email if name is missing
function parseNameFromEmail(email: string): string {
    const localPart = email.split('@')[0];
    const parts = localPart.split(/[._-]/);
    return parts
        .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(' ');
}

async function seedUsers() {
    console.log('🚀 Starting bulk user import...\n');

    // Read and parse CSV
    console.log('📖 Reading CSV file...');
    const csvContent = readFileSync('./scripts/company_users.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
    }) as EmployeeRow[];

    console.log(`✅ Found ${records.length} employees in CSV\n`);

    // Build email -> UUID lookup map for managers
    const emailToIdMap = new Map<string, string>();
    records.forEach(row => {
        if (row.Employee_Email) {
            emailToIdMap.set(row.Employee_Email.toLowerCase().trim(), emailToUuid(row.Employee_Email));
        }
    });

    // Transform records to user profiles
    console.log('🔄 Transforming employee records...');
    const profiles: UserProfile[] = records.map(row => {
        const email = row.Employee_Email.toLowerCase().trim();
        const managerId = row.Manager_Email
            ? emailToIdMap.get(row.Manager_Email.toLowerCase().trim())
            : undefined;

        // Extract name from Employee_Name or generate from email
        let name = row.Employee_Name || parseNameFromEmail(email);
        name = name.trim();

        return {
            id: emailToUuid(email),
            email,
            name,
            title: row.Employee_Title || '',
            department: row.Department || '',
            team: row.Team || '',
            employee_id: row.Employee_ID || '',
            manager_id: managerId,
            region: row.Region || '',
            country: row.Country || '',
            role: email === 'yoann.leny@monks.com' ? 'admin' : 'user',
        };
    });

    // Batch insert (100 at a time)
    const BATCH_SIZE = 100;
    const batches = [];
    for (let i = 0; i < profiles.length; i += BATCH_SIZE) {
        batches.push(profiles.slice(i, i + BATCH_SIZE));
    }

    console.log(`📦 Split into ${batches.length} batches of ${BATCH_SIZE}\n`);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        console.log(`⏳ Processing batch ${i + 1}/${batches.length} (${batch.length} users)...`);

        const { data, error } = await supabase
            .from('user_profiles')
            .upsert(batch, {
                onConflict: 'email',
                ignoreDuplicates: false,
            });

        if (error) {
            console.error(`❌ Error in batch ${i + 1}:`, error.message);
            errorCount += batch.length;
        } else {
            console.log(`✅ Batch ${i + 1} completed successfully`);
            successCount += batch.length;
        }

        // Small delay to avoid rate limiting
        if (i < batches.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    console.log('\n📊 Import Summary:');
    console.log(`   ✅ Success: ${successCount} users`);
    console.log(`   ❌ Errors: ${errorCount} users`);
    console.log(`   📧 Admin: yoann.leny@monks.com\n`);

    // Verify admin user
    const { data: adminUser } = await supabase
        .from('user_profiles')
        .select('id, email, name, role')
        .eq('email', 'yoann.leny@monks.com')
        .single();

    if (adminUser) {
        console.log('👤 Admin user verified:');
        console.log(`   Email: ${adminUser.email}`);
        console.log(`   Name: ${adminUser.name}`);
        console.log(`   Role: ${adminUser.role}`);
        console.log(`   ID: ${adminUser.id}\n`);
    }

    // Show statistics
    const { count: totalUsers } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

    const { count: usersWithManagers } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .not('manager_id', 'is', null);

    console.log('📈 Database Statistics:');
    console.log(`   Total users in DB: ${totalUsers}`);
    console.log(`   Users with managers: ${usersWithManagers}\n`);

    console.log('✨ Import completed!');
    console.log('\n⚠️  NEXT STEPS:');
    console.log('1. Update auth callback to link pre-seeded profiles');
    console.log('2. Users must log in via Google OAuth to activate accounts');
    console.log('3. Run migration 005 & 006 if not already done\n');
}

// Run the seed function
seedUsers()
    .then(() => {
        console.log('👍 All done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
