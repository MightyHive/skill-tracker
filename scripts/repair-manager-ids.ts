
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import Papa from 'papaparse';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

// Bypass SSL verification for local dev
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing environment variables. Check .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface CsvRow {
    employee_id: string;
    work_email: string;
    manager_email: string;
}

async function repairManagerIds() {
    console.log('--- Repairing Manager IDs ---');

    // 1. Read CSV
    const csvPath = path.resolve(__dirname, 'company_users.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const { data } = Papa.parse<CsvRow>(csvContent, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim().replace(/\s+/g, '_').toLowerCase()
    });

    console.log(`Parsed ${data.length} rows from CSV.`);

    // 2. Fetch all current users (email -> id map)
    const { data: users, error } = await supabase
        .from('user_profiles')
        .select('id, email');

    if (error) {
        console.error('Failed to fetch users:', error);
        return;
    }

    const emailToId = new Map<string, string>();
    users.forEach(u => emailToId.set(u.email.toLowerCase(), u.id));
    console.log(`Loaded ${emailToId.size} users from DB.`);

    // 3. Update managers
    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const row of data) {
        if (!row.work_email || !row.manager_email) {
            skippedCount++;
            continue;
        }

        const userId = emailToId.get(row.work_email.toLowerCase());
        const managerId = emailToId.get(row.manager_email.toLowerCase());

        if (!userId) {
            console.warn(`User not found in DB: ${row.work_email}`);
            errorCount++;
            continue;
        }

        if (!managerId) {
            console.warn(`Manager not found in DB: ${row.manager_email} (for user ${row.work_email})`);
            // This might happen if manager wasn't imported or is external
            continue;
        }

        // Update
        const { error: updateError } = await supabase
            .from('user_profiles')
            .update({ manager_id: managerId })
            .eq('id', userId);

        if (updateError) {
            console.error(`Failed to update ${row.work_email}:`, updateError);
            errorCount++;
        } else {
            updatedCount++;
            if (updatedCount % 10 === 0) process.stdout.write('.');
        }
    }

    console.log('\n--- Repair Complete ---');
    console.log(`Updated: ${updatedCount}`);
    console.log(`Skipped (no manager/email): ${skippedCount}`);
    console.log(`Errors (missing users): ${errorCount}`);
}

repairManagerIds().catch(console.error);
