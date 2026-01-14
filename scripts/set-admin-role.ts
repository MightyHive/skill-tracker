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

async function setAdminRole() {
    const { data, error } = await supabase
        .from('user_profiles')
        .update({ role: 'admin' })
        .eq('email', 'yoann.leny@monks.com')
        .select();

    if (error) {
        console.error('Error updating role:', error);
        process.exit(1);
    }

    console.log('Successfully updated user role to admin:', data);
}

setAdminRole();
