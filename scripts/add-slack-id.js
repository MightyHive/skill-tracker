
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, serviceRoleKey);

const migrationSql = `
-- Add slack_id to user_profiles if it doesn't exist
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS slack_id TEXT;
`;

async function runMigration() {
    console.log('🚀 Running migration to add slack_id...');

    // We try to use RPC but if it fails we ask the user to run it manually
    const { error } = await supabase.rpc('exec_sql', { sql: migrationSql });

    if (error) {
        console.error('❌ Error running migration via RPC:', error);
        console.log('\n⚠️ PLEASE RUN THE FOLLOWING SQL IN YOUR SUPABASE SQL EDITOR:');
        console.log('------------------------------------------------------------');
        console.log(migrationSql);
        console.log('------------------------------------------------------------\n');
        // We don't exit(1) because we want to continue with the other tasks if the user already ran it
    } else {
        console.log('✅ Migration successful!');
    }
}

runMigration();
