// Bypass certificate validation for local development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing environment variables!');
    console.log('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing');
    console.log('SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? 'Set' : 'Missing');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function updateManagerRole() {
    // Find Brianna by name
    const { data: users, error: searchError } = await supabase
        .from('user_profiles')
        .select('id, name, email, role')
        .ilike('name', '%brianna%');

    if (searchError) {
        console.error('Error searching for user:', searchError);
        return;
    }

    if (!users || users.length === 0) {
        console.log('No user found with name containing "Brianna"');
        return;
    }

    console.log('Found users:', users);

    // Update each found user to have manager role
    for (const user of users) {
        console.log(`\nUpdating ${user.name} (${user.email}) from role "${user.role}" to "manager"...`);

        const { error: updateError } = await supabase
            .from('user_profiles')
            .update({ role: 'manager' })
            .eq('id', user.id);

        if (updateError) {
            console.error(`Error updating ${user.name}:`, updateError);
        } else {
            console.log(`✅ Successfully updated ${user.name} to manager role`);
        }
    }
}

updateManagerRole()
    .then(() => {
        console.log('\n✨ Script completed');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Script error:', error);
        process.exit(1);
    });
