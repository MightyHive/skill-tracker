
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

async function debugCockpit() {
    console.log('--- Debugging Cockpit Logic ---');

    // 1. Get Yoann's info
    const { data: yoann, error: userError } = await supabase
        .from('user_profiles')
        .select('id, email, role')
        .eq('email', 'yoann.leny@monks.com')
        .single();

    if (userError || !yoann) {
        console.error('Yoann not found:', userError);
        return;
    }
    console.log('User:', yoann);

    // 2. Call RPC get_all_reports
    console.log(`Calling get_all_reports('${yoann.id}')...`);
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_all_reports', {
        manager_user_id: yoann.id
    });

    if (rpcError) {
        console.error('RPC Error:', rpcError);
    } else {
        console.log(`RPC returned ${rpcData?.length || 0} rows.`);
        console.log('RPC Data:', rpcData);
    }

    // 3. Check Direct Reports manually
    const { data: directReports, error: directError } = await supabase
        .from('user_profiles')
        .select('id, email, manager_id')
        .eq('manager_id', yoann.id);

    if (directError) {
        console.error('Direct Reports Query Error:', directError);
    } else {
        console.log(`Direct SQL check found ${directReports?.length} reports:`, directReports);
    }
}

debugCockpit().catch(console.error);
