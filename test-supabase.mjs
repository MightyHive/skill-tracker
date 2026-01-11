import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Manually parse .env.local
const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) env[key.trim()] = value.trim();
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function listTables() {
    console.log(`Checking project: ${supabaseUrl}`);

    // Query the schema information directly
    const { data, error } = await supabase.rpc('get_tables'); // This might not exist, let's try a different approach

    // Alternative: query a system table if possible, or just try to select from information_schema
    // But Supabase REST API doesn't allow direct information_schema access easily.
    // Let's just try to insert a dummy record or check if the table exists by a small query.

    console.log('Testing access to user_profiles...');
    const { data: tableCheck, error: tableError } = await supabase
        .from('user_profiles')
        .select('*')
        .limit(0);

    if (tableError) {
        if (tableError.code === 'PGRST205') {
            console.log('❌ TABLE MISSING: user_profiles does not exist in the public schema.');
        } else {
            console.log('❌ ERROR:', tableError.message);
        }
    } else {
        console.log('✅ SUCCESS: user_profiles table is found!');
    }
}

listTables();
