const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const https = require('https');

// Ignore SSL certificate errors (same as the app)
const agent = new https.Agent({
    rejectUnauthorized: false
});

// Load environment variables from .env.local manually
const envPath = path.resolve(process.cwd(), '.env.local');
let supabaseUrl = '';
let serviceRoleKey = '';

try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const envLines = envContent.split('\n');

    for (const line of envLines) {
        const [key, value] = line.split('=');
        if (key === 'NEXT_PUBLIC_SUPABASE_URL') {
            supabaseUrl = value;
        } else if (key === 'SUPABASE_SERVICE_ROLE_KEY') {
            serviceRoleKey = value;
        }
    }
} catch (error) {
    console.error('❌ Error reading .env.local file:', error.message);
    process.exit(1);
}

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase environment variables in .env.local');
    console.error('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
    console.error('SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? '✓' : '✗');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
    global: { fetch: (url, options = {}) => fetch(url, { ...options, agent }) }
});

// Web Analytics skills to add
const webAnalyticsSkills = [
    'Adobe Analytics',
    'Adobe Campaign',
    'Adobe Experience Manager (AEM)',
    'Adobe Target',
    'Amplitude',
    'BlueConic',
    'Charles Fiddler proxy',
    'Google Analytics 360',
    'Google Analytics 4',
    'Google Optimize',
    'Google Tag Manager',
    'Heap',
    'Lytics',
    'mParticle',
    'Piwik',
    'Segment IO',
    'Segment IO Tag Management',
    'Snowplow',
    'Tealium CDP',
    'Tealium Tag Management',
    'Treasure Data CDP',
    'Appsflyer',
    'Hotjar',
    'Firebase Engage'
];

async function addWebAnalyticsSkills() {
    console.log('🚀 Adding Web Analytics skills to Supabase...');

    try {
        // First check existing skills to avoid duplicates
        const { data: existingSkills, error: fetchError } = await supabase
            .from('skill_catalog')
            .select('name')
            .eq('category', 'WEB ANALYTICS');

        if (fetchError) {
            console.error('❌ Error fetching existing skills:', fetchError);
            return;
        }

        const existingSkillNames = new Set(existingSkills.map(skill => skill.name));
        const newSkills = webAnalyticsSkills.filter(skill =>
            !existingSkillNames.has(skill)
        );

        if (newSkills.length === 0) {
            console.log('✅ All Web Analytics skills already exist!');
            return;
        }

        console.log(`📝 Adding ${newSkills.length} new Web Analytics skills...`);

        // Prepare skills data for insertion
        const skillsToInsert = newSkills.map(skillName => ({
            name: skillName,
            category: 'WEB ANALYTICS',
            description: `${skillName} - Web Analytics and Marketing Technology skill`
        }));

        // Insert new skills
        const { data, error } = await supabase
            .from('skill_catalog')
            .insert(skillsToInsert)
            .select();

        if (error) {
            console.error('❌ Error inserting skills:', error);
            return;
        }

        console.log(`✅ Successfully added ${data.length} Web Analytics skills!`);
        console.log('\n📋 Added skills:');
        data.forEach(skill => {
            console.log(`  • ${skill.name}`);
        });

        // Show total count
        const { data: totalSkills, error: countError } = await supabase
            .from('skill_catalog')
            .select('name', { count: 'exact' })
            .eq('category', 'WEB ANALYTICS');

        if (!countError) {
            console.log(`\n📊 Total Web Analytics skills: ${totalSkills.length}`);
        }

    } catch (error) {
        console.error('❌ Unexpected error:', error);
    }
}

addWebAnalyticsSkills();