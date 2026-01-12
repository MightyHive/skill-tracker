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

// Project Management skills to add
const projectManagementSkills = [
    'Agile – Kanplan',
    'Agile Methodology',
    'Asana Setup & Maintenance',
    'Availability Management',
    'Capacity Management',
    'Change Implementation Planning and Management',
    'Change Management',
    'Confluence Setup & Maintenance',
    'Contract Management',
    'Cost Management optimisation',
    'Deployment Management',
    'Incident Management',
    'Jira Setup & Maintenance',
    'Performance Management',
    'Pre Sales demo',
    'Problem Management',
    'Project Planning',
    'Project Tracking & Documentation',
    'Quality Management',
    'Relationship Management',
    'Release Management',
    'Requirements definition and Management',
    'Scrum Master',
    'Service Level Management',
    'Workflow processes'
];

async function addProjectManagementSkills() {
    console.log('🚀 Adding Project Management skills to Supabase...');

    try {
        // First check existing skills to avoid duplicates
        const { data: existingSkills, error: fetchError } = await supabase
            .from('skill_catalog')
            .select('name')
            .eq('category', 'PROJECT MANAGEMENT');

        if (fetchError) {
            console.error('❌ Error fetching existing skills:', fetchError);
            return;
        }

        const existingSkillNames = new Set(existingSkills.map(skill => skill.name));
        const newSkills = projectManagementSkills.filter(skill =>
            !existingSkillNames.has(skill)
        );

        if (newSkills.length === 0) {
            console.log('✅ All Project Management skills already exist!');
            return;
        }

        console.log(`📝 Adding ${newSkills.length} new Project Management skills...`);

        // Prepare skills data for insertion
        const skillsToInsert = newSkills.map(skillName => ({
            name: skillName,
            category: 'PROJECT MANAGEMENT',
            description: `${skillName} - Project Management skill`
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

        console.log(`✅ Successfully added ${data.length} Project Management skills!`);
        console.log('\n📋 Added skills:');
        data.forEach(skill => {
            console.log(`  • ${skill.name}`);
        });

        // Show total count
        const { data: totalSkills, error: countError } = await supabase
            .from('skill_catalog')
            .select('name', { count: 'exact' })
            .eq('category', 'PROJECT MANAGEMENT');

        if (!countError) {
            console.log(`\n📊 Total Project Management skills: ${totalSkills.length}`);
        }

    } catch (error) {
        console.error('❌ Unexpected error:', error);
    }
}

addProjectManagementSkills();