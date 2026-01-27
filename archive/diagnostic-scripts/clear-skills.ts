
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase environment variables');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function clearSkills() {
    console.log('🗑️  Clearing all skills from the catalog...');

    const { error } = await supabase
        .from('skill_catalog')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows

    if (error) {
        console.error('❌ Error clearing skills:', error);
        return;
    }

    console.log('✅ Successfully removed all skills from the catalog.');
    console.log('   - Cascaded deletes to user_skills');
    console.log('   - Set Linked skills to NULL in user_certifications');
}

clearSkills();
