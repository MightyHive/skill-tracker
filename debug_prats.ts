
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing env vars");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPratsState() {
    const email = 'prats.kulkarni@monks.com';
    console.log(`Checking state for ${email}...`);

    // 1. Check Auth User
    const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
    if (authError) console.error("Auth list error:", authError);

    const authUser = users.find(u => u.email?.toLowerCase().includes('prat'));
    console.log("Auth User:", authUser ? { id: authUser.id, email: authUser.email, last_sign_in: authUser.last_sign_in_at } : "NONE");

    // 2. Check Profile(s)
    const { data: profiles, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .ilike('email', '%prat%');

    if (profileError) console.error("Profile error:", profileError);

    console.log("Profiles found:", profiles?.length);
    profiles?.forEach(p => {
        console.log(`- Profile ID: ${p.id} | Email: ${p.email} | Name: ${p.name} | Manager: ${p.manager_id}`);
        if (authUser && p.id === authUser.id) {
            console.log("  >>> MATCHES AUTH ID ✅");
        } else if (authUser) {
            console.log("  >>> MISMATCH ❌");
        }
    });

}

checkPratsState();
