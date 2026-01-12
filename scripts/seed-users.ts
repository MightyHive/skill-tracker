
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { randomUUID } from 'crypto';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase environment variables');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

const usersData = [
    { email: "tyler.vinnola@monks.com", full_name: "Tyler Vinnola", job_title: "Junior Project Manager", Department: "Project Management", country: "United States of America", region: "NAMER" },
    { email: "franco.urbinati@monks.com", full_name: "Franco Urbinati", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "alejandra.jaime.moros@monks.com", full_name: "Alejandra Jaime Moros", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "huiyan.wan@monks.com", full_name: "Huiyan Wan", job_title: "Senior Lead Data Science", Department: "DS&T", country: "United Kingdom", region: "EMEA" },
    { email: "lauren.stanek@monks.com", full_name: "Lauren Stanek", job_title: "Senior Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "yoann.leny@monks.com", full_name: "Yoann Leny", job_title: "Global Director of Business Intelligence", Department: "Data Solutions", country: "United States of America", region: "NAMER" },
    { email: "maryse.issautier@monks.com", full_name: "Maryse Issautier", job_title: "Director, DDM Consulting", Department: "DS&T", country: "Canada", region: "NAMER" },
    { email: "geoff.parent@monks.com", full_name: "Geoff Parent", job_title: "Technical Consulting Lead, DDM", Department: "DS&T", country: "United States of America", region: "NAMER" },
    { email: "jose.badaro@monks.com", full_name: "Jose Badaro", job_title: "Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "gabriel.machado@monks.com", full_name: "Gabriel Machado", job_title: "Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "wallace.cordeiro@monks.com", full_name: "Wallace Cordeiro", job_title: "Junior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "branimir.milovanovic@monks.com", full_name: "Branimir Milovanovic", job_title: "VP, Finance", Department: "FP&A", country: "Canada", region: "NAMER" },
    { email: "koichi.sakamaki@monks.com", full_name: "Koichi Sakamaki", job_title: "Senior Data Engineer", Department: "DS&T", country: "United States of America", region: "NAMER" },
    { email: "hannah.stone@monks.com", full_name: "Hannah Stone", job_title: "Director, Marketing Analytics", Department: "Analytics", country: "United States of America", region: "NAMER" },
    { email: "gabriel.morao@monks.com", full_name: "Gabriel Morao", job_title: "Junior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "claudia.cordes@monks.com", full_name: "Claudia Cordes", job_title: "Associate Director, Media Analytics", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "alex.bunescu@monks.com", full_name: "Alex Bunescu", job_title: "Lead Consultant", Department: "Data Consulting", country: "Sweden", region: "EMEA" },
    { email: "matt.bailey@monks.com", full_name: "Matthew Bailey", job_title: "Senior Data Consultant", Department: "DS&T", country: "United Kingdom", region: "EMEA" },
    { email: "erin.crump@monks.com", full_name: "Erin Crump", job_title: "Director, Data & Digital Media Solutions", Department: "Data Consulting", country: "United States of America", region: "NAMER" },
    { email: "nik.cuculovski@monks.com", full_name: "Nik Cuculovski", job_title: "Senior Vice President, Global Analytics & Product", Department: "Analytics", country: "United States of America", region: "NAMER" },
    { email: "stephen.paolini@monks.com", full_name: "Stephen Paolini", job_title: "Sr. Director Media Strategy & Planning", Department: "Analytics", country: "United States of America", region: "NAMER" },
    { email: "ivy.wang@monks.com", full_name: "Ivy Wang", job_title: "Senior Marketing Analyst II", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "angelica.mendez@monks.com", full_name: "Andrea Méndez Domínguez", job_title: "Senior Analyst, Data & Insights", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "gersom.gaxiola@monks.com", full_name: "Gersom Gaxiola Macías", job_title: "Data Analyst", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "oriel.lacey@monks.com", full_name: "Oriel Lacey", job_title: "Associate Media Analyst", Department: "Data Analytics", country: "United Kingdom", region: "EMEA" },
    { email: "jessica.perez@monks.com", full_name: "Jessica Pérez Santiago", job_title: "Data Manager Jr", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "fernanda.martinez@monks.com", full_name: "María Martínez Jiménez", job_title: "Senior Analyst, Data & Insights", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "sharon.hidalgo@monks.com", full_name: "Sharon Hidalgo Nuñez", job_title: "Data Analyst Sr", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "ivette.zertuche@monks.com", full_name: "Ivette Zertuche", job_title: "Senior Analyst, Data & Insights", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "bharati.malik@monks.com", full_name: "Bharati Vinodkumar Malik", job_title: "Senior Analyst I", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "nick.krone@monks.com", full_name: "Nicholas Krone", job_title: "Senior Analyst II", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "katie.wheatley@monks.com", full_name: "Katie Wheatley", job_title: "Senior Lead Data Architect", Department: "DS&T", country: "United Kingdom", region: "EMEA" },
    { email: "mohamed.yehia@monks.com", full_name: "Mohamed Yehia Mohamed Hussein", job_title: "Data Insights Manager", Department: "Data Analytics", country: "Egypt", region: "EMEA" },
    { email: "mohamed.galal@monks.com", full_name: "Mohamed Ahmed Galal", job_title: "Senior Data Analyst", Department: "Data Analytics", country: "Egypt", region: "EMEA" },
    { email: "anabella.carelli@monks.com", full_name: "Anabella Carelli", job_title: "Associate Director, Analytics", Department: "Data Consulting", country: "Argentina", region: "LATAM" },
    { email: "teresa.sanchez@monks.com", full_name: "Teresa Sanchez Sanchez", job_title: "Project Manager Trainee", Department: "Project Management", country: "Mexico", region: "LATAM" },
    { email: "gloria.juarez@monks.com", full_name: "Gloria Juarez Alberto", job_title: "Senior Manager, Data & Insights", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "juana.masanet@monks.com", full_name: "Juana Masanet", job_title: "BI Team Lead", Department: "Data Consulting", country: "Argentina", region: "LATAM" },
    { email: "thin.briseno@monks.com", full_name: "Thin Briseno", job_title: "Senior Insights & Research Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "carlos.lomelin@monks.com", full_name: "Carlos Lomelín Araoz", job_title: "Sr. Project Manager", Department: "Project Management", country: "Mexico", region: "LATAM" },
    { email: "martin.bergler@monks.com", full_name: "Martin Bergler", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "julieta.rivero@monks.com", full_name: "Julieta Rivero", job_title: "Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "liliana.vilchis@monks.com", full_name: "Liliana Vilchis Cuellar", job_title: "Senior Data Insights Analyst", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "margarita.sanchez@monks.com", full_name: "Margarita Martínez Sánchez", job_title: "Insights & Research Analyst", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "juan.padilla@monks.com", full_name: "Juan Padilla Becerril", job_title: "Data Analyst Sr", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "kyle.jost@monks.com", full_name: "Kyle Jost", job_title: "Senior Consultant, Data", Department: "DS&T", country: "United States of America", region: "NAMER" },
    { email: "nicholas.ganem@monks.com", full_name: "Nicholas Ganem", job_title: "Senior Consultant, Data", Department: "DS&T", country: "United States of America", region: "NAMER" },
    { email: "chris.l.v.martin@monks.com", full_name: "Chris Martin", job_title: "Director, Solutions Engineering", Department: "Data Solutions", country: "United Kingdom", region: "EMEA" },
    { email: "youssef.hallal@monks.com", full_name: "Youssef Mohamad Hallal", job_title: "Senior Director, Data", Department: "Data Consulting", country: "United Arab Emirates", region: "EMEA" },
    { email: "nick.loadman@monks.com", full_name: "Nick Loadman", job_title: "Director of Data APAC SME", Department: "Data Solutions", country: "Australia", region: "APAC" },
    { email: "masaomi.takano@monks.com", full_name: "Masaomi Takano （高野 正臣 - タカノ マサオミ）", job_title: "Data Director", Department: "Data Solutions", country: "Japan", region: "APAC" },
    { email: "anca.ghita@monks.com", full_name: "Anca Ghita", job_title: "Senior Project Manager", Department: "DS&T", country: "Australia", region: "APAC" },
    { email: "vittoria.paula@monks.com", full_name: "Vittoria de Paula", job_title: "Junior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "luong.ha@monks.com", full_name: "Luong Ha", job_title: "Senior Analyst II", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "douglas.franquiz@monks.com", full_name: "Douglas Franquiz", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "ivan.pfaab@monks.com", full_name: "Ivan Pfaab", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "emilia.zamudio@monks.com", full_name: "Emilia Zamudio Pineda", job_title: "Data Manager", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "rafael.too@monks.com", full_name: "Rafael Too", job_title: "Senior Account Manager", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "rachelturner@monks.com", full_name: "Rachel Turner", job_title: "Senior Lead Analytics Architect", Department: "DS&T", country: "United Kingdom", region: "EMEA" },
    { email: "helen.nash@monks.com", full_name: "Helen Nash", job_title: "Senior Analytics Architect", Department: "DS&T", country: "United Kingdom", region: "EMEA" },
    { email: "gustavo.rocha@monks.com", full_name: "Gustavo Barbosa", job_title: "Senior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "matheus.cerqueira@monks.com", full_name: "Matheus Cerqueira", job_title: "Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "zane.vd.put@monks.com", full_name: "Zane Van de Put", job_title: "Enterprise Consulting Manager, DDM", Department: "DS&T", country: "United States of America", region: "NAMER" },
    { email: "michele.silva@monks.com", full_name: "Michele Fernanda", job_title: "Junior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "raphael.kohn@monks.com", full_name: "Raphael Kohn", job_title: "Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "vinicius.castelo@monks.com", full_name: "Vinicius Castelo", job_title: "Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "ana.pellico@monks.com", full_name: "Ana de la Paz Pellico Villar", job_title: "Project Manager", Department: "Project Management", country: "Mexico", region: "LATAM" },
    { email: "pablo.degiano@monks.com", full_name: "Pablo De Giano", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "nathan.ferreira@monks.com", full_name: "Nathan Ferreira", job_title: "Junior Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "carlos.pereira@monks.com", full_name: "Carlos Pereira", job_title: "Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "luana.mayume@monks.com", full_name: "Mayume Eizuka", job_title: "Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "bianca.baldoni@monks.com", full_name: "Bianca Seolin", job_title: "Junior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "caio.candido@monks.com", full_name: "Caio Candido", job_title: "Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "noa.kramer@monks.com", full_name: "Noa Kramer", job_title: "Junior Project Manager", Department: "Project Management", country: "United States of America", region: "NAMER" },
    { email: "patricia.andrade@monks.com", full_name: "Patricia Andrade", job_title: "Project Managers - 1", Department: "Project Management", country: "Mexico", region: "LATAM" },
    { email: "florencia.iglesias@monks.com", full_name: "Florencia Iglesias", job_title: "Director, Data Hub", Department: "Data Consulting", country: "Argentina", region: "LATAM" },
    { email: "facundo.cenizo@monks.com", full_name: "Facundo Cenizo", job_title: "Senior Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "edgar.baeza@monks.com", full_name: "Edgar Baeza Blancas", job_title: "Senior Analyst, Data & Insights", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "karime.nava@monks.com", full_name: "Karime Nava Serrano", job_title: "Data Analyst Sr", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "marian.arroyo@monks.com", full_name: "Marian Arroyo Guzmán", job_title: "Data Analyst Sr.", Department: "Data Analytics", country: "Mexico", region: "LATAM" },
    { email: "martin.fernandez@monks.com", full_name: "Martín Fernández", job_title: "Lead Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "lucas.martinez@monks.com", full_name: "Lucas Martinez", job_title: "Lead Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "gaston.baeza@monks.com", full_name: "Gastón Baeza", job_title: "Lead Technical Solutions Engineer, Data", Department: "DS&T", country: "Argentina", region: "LATAM" },
    { email: "andrew.stricklin@monks.com", full_name: "Andrew Stricklin", job_title: "Associate Director, Data Engineering", Department: "DS&T", country: "United States of America", region: "NAMER" },
    { email: "divya.annadevara@monks.com", full_name: "Divya Annadevara", job_title: "Director, Media Analytics", Department: "Analytics", country: "India", region: "APAC" },
    { email: "nithin.nizar@monks.com", full_name: "Nithin Nizar", job_title: "Manager, Data Engineering", Department: "Data Analytics", country: "Canada", region: "NAMER" },
    { email: "wesley.silva@monks.com", full_name: "Wesley Silva", job_title: "Junior Technology Technical Lead", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "jason.banich@monks.com", full_name: "Jason Banich", job_title: "Director of Engineering, DDM", Department: "Analytics", country: "United States of America", region: "NAMER" },
    { email: "matt.arabie-ngo@monks.com", full_name: "Matt Arabie-Ngo", job_title: "Senior Director, Data Engineering", Department: "Analytics", country: "United States of America", region: "NAMER" },
    { email: "pablo.corzo@monks.com", full_name: "Pablo Corzo Fernandez", job_title: "Senior Director, Media Product", Department: "Analytics", country: "United States of America", region: "NAMER" },
    { email: "natalia.casartelli.ortolani@monks.com", full_name: "Natalia Casartelli Ortolani", job_title: "Senior Project Manager, Data", Department: "DS&T", country: "Canada", region: "NAMER" },
    { email: "collin.mielke@monks.com", full_name: "Collin Mielke", job_title: "Senior Marketing Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "purvasarang.shah@monks.com", full_name: "Purva Sarang Shah", job_title: "Senior Analyst I", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "mahe.jabeen@monks.com", full_name: "Mahe Jabeen Abdul", job_title: "Senior Marketing Analyst I", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "maria.miura@monks.com", full_name: "Maria Paula Correia Pinto", job_title: "Senior Data Strategist", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "pedro.rossi@monks.com", full_name: "Pedro Rossi", job_title: "Data Manager", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "mathias.unger@monks.com", full_name: "Mathias Unger", job_title: "Director, TSE, LATAM", Department: "Data Solutions", country: "Argentina", region: "LATAM" },
    { email: "german.muller@monks.com", full_name: "Germán Muller", job_title: "Director of Data Operations, SpLA", Department: "Data Consulting", country: "Argentina", region: "LATAM" },
    { email: "juan.villanueva@monks.com", full_name: "Juan Villanueva", job_title: "Associate Technical Director SpLA, Analytics", Department: "Data Consulting", country: "Argentina", region: "LATAM" },
    { email: "enzo.felizzola@monks.com", full_name: "Enzo Felizzola", job_title: "Director, Analytics, SpLA", Department: "Data Consulting", country: "Argentina", region: "LATAM" },
    { email: "ezequiel.salvadores@monks.com", full_name: "Ezequiel Salvadores", job_title: "Associate Director Business Strategy, Data, SpLA", Department: "Data Consulting", country: "Mexico", region: "LATAM" },
    { email: "andressa.lima@monks.com", full_name: "Andressa Lima", job_title: "Junior Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "daniel.gomes@monks.com", full_name: "Daniel Gomes", job_title: "Junior Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "helder.vasconcelos@monks.com", full_name: "Helder Alves", job_title: "Senior Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "luis.santos@monks.com", full_name: "Luis dos Santos", job_title: "Technology Head", Department: "Data Analytics", country: "Brazil", region: "LATAM" },
    { email: "basia.roger@monks.com", full_name: "Barbara Roger", job_title: "Senior Web Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "fulya.korkmaz@monks.com", full_name: "Fulya Korkmaz", job_title: "Senior Insights Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "nat.lerdwattananon@monks.com", full_name: "Nat Lerdwattananon", job_title: "Project Manager", Department: "Project Management", country: "Thailand", region: "APAC" },
    { email: "nick.rhodes@monks.com", full_name: "Nick Rhodes", job_title: "R&D Director", Department: "Data Analytics", country: "United Kingdom", region: "EMEA" },
    { email: "mechelle.warneke@monks.com", full_name: "Mechelle Warneke", job_title: "Senior Web Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "kate.moynahan@monks.com", full_name: "Kate Moynahan", job_title: "Senior Web Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "elizabet.nikolova@monks.com", full_name: "Elizabet Nikolova", job_title: "Senior Paid Social & Data Specialist", Department: "Data Analytics", country: "Netherlands", region: "EMEA" },
    { email: "lea.liu@monks.com", full_name: "Xianyue Liu", job_title: "Senior Marketing Analyst", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "yuyu.fan@monks.com", full_name: "Yuyu Fan", job_title: "Senior Analyst I", Department: "Data Analytics", country: "United States of America", region: "NAMER" },
    { email: "diego.gomezar@monks.com", full_name: "Diego Gomez Arciniegas", job_title: "Senior Consultant, Data", Department: "DS&T", country: "Canada", region: "NAMER" },
    { email: "nyamekye.boaten@monks.com", full_name: "Nyamekye Boaten", job_title: "Senior Analytics Associate", Department: "DS&T", country: "Canada", region: "NAMER" },
    { email: "oksana.davydenko@monks.com", full_name: "Oksana Davydenko", job_title: "Senior Manager, Data", Department: "DS&T", country: "Canada", region: "NAMER" }
];

async function seedUsers() {
    console.log(`🌱 Beginning seed of ${usersData.length} users...`);

    for (const u of usersData) {
        console.log(`Seeding ${u.full_name}...`);

        // Generate a random ID since these aren't real auth users yet
        const profileId = randomUUID();

        const { error: profileError } = await supabase
            .from('user_profiles')
            .upsert({
                id: profileId,
                name: u.full_name,
                email: u.email,
                title: u.job_title,
                department: u.Department,
                country: u.country,
                region: u.region,
                updated_at: new Date().toISOString()
            }, { onConflict: 'email' });

        if (profileError) {
            console.error(`❌ Error seeding ${u.email}:`, profileError);
        }
    }

    console.log('✅ User seeding completed.');
}

seedUsers();
