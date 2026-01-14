import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Bypass SSL certificate validation for development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Load environment variables from .env.local
dotenv.config({ path: path.join(__dirname, '..', '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function addIsActiveColumn() {
    console.log('Adding is_active column to skill_catalog...');

    // Note: Supabase doesn't support DDL via the client library
    // This would need to be run manually in the Supabase SQL editor
    // For now, we'll just verify the table structure

    const { data, error } = await supabase
        .from('skill_catalog')
        .select('*')
        .limit(1);

    if (error) {
        console.error('Error accessing skill_catalog:', error);
        process.exit(1);
    }

    console.log('Sample skill record:', data?.[0]);
    console.log('\nPlease run the following SQL in Supabase SQL Editor:');
    console.log('ALTER TABLE skill_catalog ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;');
    console.log('UPDATE skill_catalog SET is_active = TRUE WHERE is_active IS NULL;');
}

addIsActiveColumn();
