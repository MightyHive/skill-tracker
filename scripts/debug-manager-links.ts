
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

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

async function debugManagerLinks() {
    console.log('--- Debugging Manager Links ---');

    // 1. Get Yoann's info (fuzzy search)
    const { data: yoanns, error: searchError } = await supabase
        .from('user_profiles')
        .select('id, email, role')
        .ilike('email', '%yoann%');

    if (searchError) console.error('Search Error:', searchError);

    if (!yoanns || yoanns.length === 0) {
        console.error('No user found with "yoann" in email!');

        // List first 5 users to verify connection
        const { data: sample } = await supabase.from('user_profiles').select('email').limit(5);
        console.log('Sample users in DB:', sample);
        return;
    }

    const yoann = yoanns[0];
    console.log('Found Yoann:', yoann);

    // 2. Count current reports
    const { count: reportCount, error: countError } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('manager_id', yoann.id);

    console.log('Current Direct Reports Count:', reportCount);

    // Inspect Divya
    const { data: divya } = await supabase
        .from('user_profiles')
        .select('id, name, email, manager_id')
        .ilike('email', '%divya%')
        .single();

    if (divya) {
        console.log('Divya:', divya);
        if (divya.manager_id) {
            console.log(`Divya's manager_id: ${divya.manager_id}`);
            console.log(`Yoann's id:       ${yoann.id}`);
            console.log(`Match?            ${divya.manager_id === yoann.id}`);
        } else {
            console.log('Divya has NO manager_id set.');
        }
    } else {
        console.log('Divya not found.');
    }

    // 3. Find Orphans
    // We fetch all manager_ids first
    const { data: allUsers } = await supabase
        .from('user_profiles')
        .select('id, manager_id');

    const validIds = new Set(allUsers?.map(u => u.id));
    const orphanManagerIds = new Set<string>();

    allUsers?.forEach(u => {
        if (u.manager_id && !validIds.has(u.manager_id)) {
            orphanManagerIds.add(u.manager_id);
        }
    });

    console.log(`Found ${orphanManagerIds.size} unique orphan manager IDs.`);

    if (orphanManagerIds.size > 0) {
        console.log('Orphan Manager IDs:', Array.from(orphanManagerIds));

        // Check if any of these match what Yoann's deterministic UUID *would* be
        // We can't easily reproduce the determinism here without the uuid library, 
        // but the presence of orphans is strong evidence.
    }
}

debugManagerLinks().catch(console.error);
