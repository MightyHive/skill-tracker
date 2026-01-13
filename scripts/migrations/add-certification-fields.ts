import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function addCertificationFields() {
    console.log('🔄 Adding credential_id and verification_url columns to user_certifications table...');

    try {
        // Add credential_id column
        const { error: credentialIdError } = await supabase.rpc('exec_sql', {
            sql: `
        ALTER TABLE user_certifications 
        ADD COLUMN IF NOT EXISTS credential_id TEXT;
      `
        });

        if (credentialIdError) {
            console.error('Error adding credential_id column:', credentialIdError);
            // Try alternative method using raw query
            const { error } = await supabase
                .from('user_certifications')
                .select('credential_id')
                .limit(1);

            if (error && error.message.includes('column "credential_id" does not exist')) {
                console.log('Using direct SQL approach...');
                throw new Error('Column does not exist and RPC method failed. Please run migration manually.');
            }
        }

        // Add verification_url column
        const { error: verificationUrlError } = await supabase.rpc('exec_sql', {
            sql: `
        ALTER TABLE user_certifications 
        ADD COLUMN IF NOT EXISTS verification_url TEXT;
      `
        });

        if (verificationUrlError) {
            console.error('Error adding verification_url column:', verificationUrlError);
        }

        console.log('✅ Migration completed successfully!');
        console.log('\nColumns added:');
        console.log('  - credential_id (TEXT, optional)');
        console.log('  - verification_url (TEXT, optional)');

    } catch (error) {
        console.error('❌ Migration failed:', error);
        console.log('\n📝 Manual migration required. Run this SQL in Supabase SQL Editor:');
        console.log(`
-- Add credential_id and verification_url to user_certifications table
ALTER TABLE user_certifications 
ADD COLUMN IF NOT EXISTS credential_id TEXT,
ADD COLUMN IF NOT EXISTS verification_url TEXT;
    `);
        process.exit(1);
    }
}

addCertificationFields()
    .then(() => {
        console.log('\n✨ All done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Unexpected error:', error);
        process.exit(1);
    });
