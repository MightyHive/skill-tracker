
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkStats() {
    console.log("--- Database Data Audit ---");

    // 1. User Profiles
    const { data: profiles, error: pError } = await supabase.from('user_profiles').select('*');
    if (pError) console.error("Error fetching profiles:", pError);
    else {
        console.log(`Total Profiles: ${profiles.length}`);
        const regions = profiles.reduce((acc: any, p: any) => {
            acc[p.region || 'Unknown'] = (acc[p.region || 'Unknown'] || 0) + 1;
            return acc;
        }, {});
        console.log("Profiles by Region:", regions);
    }

    // 2. Skill Catalog
    const { data: catalog, error: cError } = await supabase.from('skill_catalog').select('*');
    if (cError) console.error("Error fetching catalog:", cError);
    else {
        console.log(`Total Skills in Catalog: ${catalog.length}`);
    }

    // 3. User Skills (Global)
    const { data: allSkills, error: sError } = await supabase.from('user_skills').select('*');
    if (sError) console.error("Error fetching all user skills:", sError);
    else {
        console.log(`Total User-Skill Records: ${allSkills.length}`);
        const certified = allSkills.filter((s: any) => s.has_cert).length;
        console.log(`Total Certified Skills: ${certified}`);
    }

    // 4. User Certifications
    const { data: certs, error: certError } = await supabase.from('user_certifications').select('*');
    if (certError) console.error("Error fetching certs:", certError);
    else {
        console.log(`Total User Certifications: ${certs.length}`);
    }

    // 5. Users with skills
    const { data: usersWithSkills, error: uwsError } = await supabase.from('user_skills').select('user_id', { count: 'exact', head: false });
    if (uwsError) console.error("Error fetching users with skills:", uwsError);
    else {
        const uniqueUsers = new Set(usersWithSkills.map((s: any) => s.user_id)).size;
        console.log(`Unique Users with at least one skill: ${uniqueUsers}`);
    }

    // 6. Specific User (Yoann Leny)
    const yoannEmail = 'yoann.leny@monks.com';
    const { data: yoann, error: yError } = await supabase.from('user_profiles').select('*').eq('email', yoannEmail).single();
    if (yError) console.error("Error fetching Yoann's profile:", yError);
    else {
        console.log(`\n--- Stats for ${yoann.name} ---`);
        console.log("Region:", yoann.region);

        const { data: ySkills, error: ysError } = await supabase.from('user_skills').select('*').eq('user_id', yoann.id);
        if (ysError) console.error("Error fetching Yoann's skills:", ysError);
        else {
            const informed = ySkills.filter((s: any) => s.proficiency > 0).length;
            const wantToLearn = ySkills.filter((s: any) => s.want_to_learn).length;
            console.log(`Informed Skills: ${informed}`);
            console.log(`Want to Learn: ${wantToLearn}`);
            console.log(`Missing Skills: ${catalog?.length! - informed}`);
        }
    }
}

checkStats();
