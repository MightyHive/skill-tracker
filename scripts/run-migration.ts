import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

const migrationSql = `
-- Add missing columns to user_profiles if they don't exist
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS team TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS profile_completeness INTEGER DEFAULT 0;

-- Remove old columns if they exist
ALTER TABLE user_profiles DROP COLUMN IF EXISTS biography;
ALTER TABLE user_profiles DROP COLUMN IF EXISTS phone_number;
ALTER TABLE user_profiles DROP COLUMN IF EXISTS phone;
ALTER TABLE user_profiles DROP COLUMN IF EXISTS bio;
`;

async function runMigration() {
    console.log('Running migration...');
    const { error } = await supabase.rpc('exec_sql', { sql: migrationSql });

    if (error) {
        console.error('Error running migration via RPC:', error);
        console.log('Attempting alternative migration method...');
        // If RPC isn't available, we might need the user to run it in Supabase SQL editor
        console.log('Please run the following SQL in your Supabase SQL Editor:');
        console.log(migrationSql);
    } else {
        console.log('Migration successful!');
    }
}

runMigration();
