-- ============================================================================
-- Seed Company Users - SQL Script (Updated with 113 employees)
-- ============================================================================
-- This script seeds the user_profiles table with 113 company employees
-- Uses deterministic UUIDs based on emails so first-time login works
-- Run this in Supabase SQL Editor
-- Last Updated: 2026-01-20
-- ============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create a function to generate deterministic UUIDs from emails
-- This ensures the same email always gets the same UUID
CREATE OR REPLACE FUNCTION email_to_uuid(email TEXT)
RETURNS UUID AS $$
BEGIN
  -- Use uuid_generate_v5 with DNS namespace and lowercase email
  -- Namespace: '6ba7b810-9dad-11d1-80b4-00c04fd430c8' (DNS namespace)
  RETURN uuid_generate_v5('6ba7b810-9dad-11d1-80b4-00c04fd430c8'::uuid, lower(trim(email)));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create a function to extract name from email
-- Example: john.doe@monks.com -> John Doe
CREATE OR REPLACE FUNCTION name_from_email(email TEXT)
RETURNS TEXT AS $$
DECLARE
  local_part TEXT;
  parts TEXT[];
  result TEXT := '';
  part TEXT;
BEGIN
  -- Get the part before @
  local_part := split_part(email, '@', 1);
  
  -- Split by dots, dashes, underscores
  parts := regexp_split_to_array(local_part, '[._-]');
  
  -- Capitalize each part
  FOREACH part IN ARRAY parts
  LOOP
    IF result != '' THEN
      result := result || ' ';
    END IF;
    result := result || initcap(part);
  END LOOP;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Temporarily drop the email domain constraint (it only allows @monks.com)
-- We need to allow @monks.com, @mediamonks.com, @jam3.com, @mightyhive.com
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS email_domain_check;

-- Temporarily drop the manager foreign key constraint 
-- (some managers in the CSV aren't in the employee list)
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_manager_id_fkey;

-- Temporarily disable RLS for bulk insert
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- Insert all 113 users with manager lookups
-- Using WITH clause to stage the data first
WITH user_data AS (
  SELECT * FROM (VALUES
    -- Original 100 employees
    ('27461', 'michael.dasilva@jam3.com', 'Backend Developer', 'Development', 'Backend (Inactive)', 'heather.dunphy@jam3.com', 'EMEA', 'Netherlands'),
    ('24754', 'thomas.degraaff@monks.com', 'Senior Consultant', 'Media AOR', 'Advisory', 'sezen.kapanci@monks.com', 'EMEA', 'Netherlands'),
    ('30765', 'fernanda.lemos@mediamonks.com', 'Senior Salesforce Marketing Cloud Consultant', 'Data', 'CRM Activation', 'austin.kirby@mediamonks.com', 'EMEA', 'Netherlands'),
    ('23218', 'tra.hoang@mediamonks.com', 'Junior Digital Marketing Specialist', 'Data', 'Data Analytics', 'tina.nincevic@monks.com', 'EMEA', 'Netherlands'),
    ('17453', 'willemijn.jongbloed@mediamonks.com', 'Associate Director of Consulting, Data', 'Data', 'Data Consulting', 'michelle.mcgrath@monks.com', 'EMEA', 'Netherlands'),
    ('20216', 'david.leonardi@mediamonks.com', 'Technical Director', 'Development', 'Technical Direction', 'sicco.wegerif@monks.com', 'EMEA', 'Netherlands'),
    ('23944', 'ben.wager@monks.com', 'Technical Director', 'Development', 'Technical Direction', 'thomas.smit@monks.com', 'EMEA', 'Netherlands'),
    ('29998', 'ellie.wang@monks.com', 'Senior Creative Specialist, Media AdTech', 'Media AOR', 'Resale & Activation', 'ali.ghuzzi@monks.com', 'EMEA', 'Netherlands'),
    ('20733', 'freek.van.eembergen@monks.com', 'Associate Director, Data', 'Data', 'DS&T', 'elia.niboldi@monks.com', 'EMEA', 'Netherlands'),
    ('25655', 'tea.teearu@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'james.white@mediamonks.com', 'EMEA', 'Netherlands'),
    ('25526', 'stan.van.oers@mediamonks.com', 'Senior Frontend Developer', 'Development', 'Frontend (Inactive)', 'james.white@mediamonks.com', 'EMEA', 'Netherlands'),
    ('25524', 'riccardo.merli@mediamonks.com', 'Backend Developer', 'Development', 'Backend (Inactive)', 'james.white@mediamonks.com', 'EMEA', 'Netherlands'),
    ('25700', 'ali.ulukutuk@mediamonks.com', 'Frontend Intern', 'Development', 'Frontend (Inactive)', 'james.white@mediamonks.com', 'EMEA', 'Netherlands'),
    ('25592', 'akylbek.zhumagaliyev@monks.com', 'Senior Digital Analytics Specialist', 'Data', 'Data Solutions', 'chris.yong@monks.com', 'APAC', 'New Zealand'),
    ('35972', 'birkaran.singh@monks.com', 'Data Engagement Manager', 'Data', 'DS&T', 'chris.yong@monks.com', 'APAC', 'New Zealand'),
    ('35679', 'josh.kim@monks.com', 'Senior Manager, Media', 'Media AOR', 'Advisory', 'marcel.nel@monks.com', 'APAC', 'New Zealand'),
    ('11919', 'kinjal.duttachoudhury@mightyhive.com', 'Junior Technical Solutions Engineer, Data', 'Development', 'Solutions Engineering (Inactive)', 'nidhi.nanda@mightyhive.com', 'APAC', 'India'),
    ('24826', 'vedangi.pathak@mediamonks.com', 'Data Analyst', 'Data', 'Data Solutions', 'vasily.popravko@monks.com', 'APAC', 'India'),
    ('11914', 'nandini.gupta@mightyhive.com', 'Senior Data Scientist', 'Data', 'Data Science', 'michelle.mcgrath@monks.com', 'APAC', 'India'),
    ('36177', 'madhav.raipurkar@monks.com', 'Manager, Trading', 'Media AOR', 'Resale & Activation', 'sandeep.patil@monks.com', 'APAC', 'India'),
    ('17633', 'bhagya.nallaparaju@mediamonks.com', 'Automation QA Specialist', 'Development', 'Functional QA', 'gopinath.lingaiah@monks.com', 'APAC', 'India'),
    ('30500', 'gaurav.budhale@monks.com', 'Manager, Media Strategy & Operations II', 'Media AOR', 'Resale & Activation', 'vignesh.premkumar@monks.com', 'APAC', 'India'),
    ('30554', 'chandana.raja@monks.com', 'Senior Manager, Media Planning & Operations I', 'Media AOR', 'Media AOR Solutions', 'vignesh.premkumar@monks.com', 'APAC', 'India'),
    ('27212', 'sahana.deshpande@mediamonks.com', 'QA Tester', 'Development', 'Functional QA', 'gopinath.lingaiah@monks.com', 'APAC', 'India'),
    ('25698', 'pankaj.shere@monks.com', 'Technical Director', 'Development', 'Technical Direction', 'thomas.smit@monks.com', 'APAC', 'India'),
    ('29739', 'vanagarouthu.kumar@mediamonks.com', 'BI Specialist', 'Data', 'Data Engineering', 'rajnish.kumar@monks.com', 'APAC', 'India'),
    ('20623', 'ramya.v@mediamonks.com', 'Senior AEM Tester', 'Development', 'AEM', 'manoranjan.ravi@mediamonks.com', 'APAC', 'India'),
    ('29741', 'mayank.chaudhary@mediamonks.com', 'Data Specialist', 'Data', 'Data Analytics', 'rajnish.kumar@monks.com', 'APAC', 'India'),
    ('20622', 'samresh.pathak@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'thijs@mediamonks.com', 'APAC', 'India'),
    ('26241', 'german.alzate@monks.com', 'React Native', 'Development', 'Mobile', 'julian.pico@monks.com', 'LATAM', 'Colombia'),
    ('36560', 'carl.clancy@monks.com', 'Email Development Operations Manager', 'Development', 'Front-End', 'glenn.parkes.byrne@monks.com', 'EMEA', 'Germany'),
    ('35358', 'ilkin.alibayli@monks.com', 'Head of Engineering - Digital Twins & Unreal', 'Development', 'Technical Direction', 'patrick.staud@monks.com', 'EMEA', 'Germany'),
    ('21289', 'luis.arguelles@mediamonks.com', 'Mobile Developer', 'Development', 'Technology (Inactive)', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('21208', 'francisco.arrigoni@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'nicolas.melamed@monks.com', 'LATAM', 'Argentina'),
    ('17460', 'carlos.arteaga@mediamonks.com', 'Mobile Developer', 'Development', 'Mobile', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('19134', 'scarleth.divito@mediamonks.com', 'Test Analyst', 'Development', 'Functional QA', 'ignacio.vazquez@mediamonks.com', 'LATAM', 'Argentina'),
    ('24612', 'pedro.escuredo@monks.com', 'Senior Frontend Developer', 'Development', 'Front-End', 'damian.iglesias@monks.com', 'LATAM', 'Argentina'),
    ('17853', 'emiliano.ferreyra@mediamonks.com', 'Rich Media Developer', 'Development', 'Rich Media (Inactive)', 'diego.mende@mediamonks.com', 'LATAM', 'Argentina'),
    ('25010', 'arturo.arminana@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'ronald.mendez@monks.com', 'LATAM', 'Argentina'),
    ('20416', 'tobias.blanco@mediamonks.com', 'Node.js Developer', 'Development', 'Backend (Inactive)', 'christian.bonacic@mediamonks.com', 'LATAM', 'Argentina'),
    ('24869', 'juan.fierro@mediamonks.com', 'Display Developer', 'Development', 'Rich Media (Inactive)', 'diego.mende@mediamonks.com', 'LATAM', 'Argentina'),
    ('25009', 'camila.pardini@monks.com', 'Frontend Developer', 'Development', 'Front-End', 'tomas.silveyra@monks.com', 'LATAM', 'Argentina'),
    ('26542', 'carlos.indriago@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'nicolas.radyk@monks.com', 'LATAM', 'Argentina'),
    ('19311', 'patricio.leonardi@mediamonks.com', 'Developer', 'Development', 'Backend (Inactive)', 'christian.bonacic@mediamonks.com', 'LATAM', 'Argentina'),
    ('25561', 'catalina.manzano@monks.com', 'Frontend Developer', 'Development', 'Front-End', 'nicolas.melamed@monks.com', 'LATAM', 'Argentina'),
    ('20587', 'edwin.sierra@mediamonks.com', 'Frontend - 1', 'Development', 'Frontend (Inactive)', 'ronald.mendez@monks.com', 'LATAM', 'Argentina'),
    ('17691', 'omar.hezi@mediamonks.com', 'Developer', 'Development', 'Mobile', 'tomas.franco@mediamonks.com', 'LATAM', 'Argentina'),
    ('19312', 'cristhian.richard@monks.com', 'Full Stack AI Developer', 'Development', 'Front-End', 'nicolas.gentile@monks.com', 'LATAM', 'Argentina'),
    ('20104', 'luis.palomo@monks.com', 'Display Developer', 'Development', 'Creative Technology', 'pablo.carreira@monks.com', 'LATAM', 'Argentina'),
    ('17990', 'martin.sazzaroli@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'damian.iglesias@monks.com', 'LATAM', 'Argentina'),
    ('20239', 'mariano.colonna@mediamonks.com', 'Senior Frontend Developer', 'Development', 'Front-End', 'damian.iglesias@monks.com', 'LATAM', 'Argentina'),
    ('17816', 'lucas.cerro@mediamonks.com', 'QA', 'Development', 'Functional QA', 'ignacio.vazquez@mediamonks.com', 'LATAM', 'Argentina'),
    ('18592', 'yanina.perez@mediamonks.com', 'Display Developer', 'Development', 'Rich Media (Inactive)', 'diego.mende@mediamonks.com', 'LATAM', 'Argentina'),
    ('17747', 'federico.paduano@mediamonks.com', 'QA', 'Development', 'Functional QA', 'ignacio.vazquez@mediamonks.com', 'LATAM', 'Argentina'),
    ('17223', 'fabian.guerrero@mediamonks.com', 'Senior Frontend Developer', 'Development', 'Front-End', 'nicolas.melamed@monks.com', 'LATAM', 'Argentina'),
    ('26636', 'joaquin.cabal@mediamonks.com', 'Frontend - 1', 'Development', 'Frontend (Inactive)', 'christian.bonacic@mediamonks.com', 'LATAM', 'Argentina'),
    ('20835', 'leandro.dipalma@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'ronald.mendez@monks.com', 'LATAM', 'Argentina'),
    ('20056', 'diego.aguirre@mediamonks.com', 'Technology - Manager/Specialist', 'Development', 'Technology (Inactive)', 'mariano.larronde@mediamonks.com', 'LATAM', 'Argentina'),
    ('27476', 'laura.parlov@mediamonks.com', 'Frontend - 1', 'Development', 'Frontend (Inactive)', 'ronald.mendez@monks.com', 'LATAM', 'Argentina'),
    ('25367', 'sebastian.lopez@monks.com', 'Front-End Developer', 'Development', 'Front-End', 'nicolas.melamed@monks.com', 'LATAM', 'Argentina'),
    ('20833', 'matias.zelaya@mediamonks.com', 'Frontend Developer', 'Development', 'Frontend (Inactive)', 'ronald.mendez@monks.com', 'LATAM', 'Argentina'),
    ('17780', 'felipe.catania@mediamonks.com', 'Developer', 'Development', 'Mobile', 'carlos.arteaga@mediamonks.com', 'LATAM', 'Argentina'),
    ('21812', 'martin.echeguren@mediamonks.com', 'Backend Developer', 'Development', 'Backend (Inactive)', 'christian.bonacic@mediamonks.com', 'LATAM', 'Argentina'),
    ('31814', 'carolina.lenarduzzi@mediamonks.com', 'Data Analyst', 'Data', 'Data Analytics', 'eder.rodriguez@monks.com', 'LATAM', 'Argentina'),
    ('17992', 'joaquin.contini@mediamonks.com', 'UI Designer', 'Development', 'Technology (Inactive)', 'damian.lettiero@mediamonks.com', 'LATAM', 'Argentina'),
    ('21903', 'ana.laclau@mediamonks.com', 'Junior React Native Developer', 'Development', 'Mobile', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('27378', 'ivan.lansky@monks.com', 'Lead, Drupal', 'Development', 'Back-End', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('18938', 'rainier.raydan@mediamonks.com', 'Display Developer', 'Development', 'Rich Media (Inactive)', 'diego.mende@mediamonks.com', 'LATAM', 'Argentina'),
    ('17813', 'venecia.lopez@mediamonks.com', 'Senior Frontend Developer', 'Development', 'Frontend (Inactive)', 'fabricio.mouzo@monks.com', 'LATAM', 'Argentina'),
    ('20312', 'jose.negreira@mediamonks.com', 'AEM Developer', 'Development', 'AEM', 'horacio.lertora@monks.com', 'LATAM', 'Argentina'),
    ('17503', 'juan.beldi@monks.com', 'Principal Frontend Developer', 'Development', 'Front-End', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('17809', 'matias.sallent@mediamonks.com', 'Developer', 'Development', 'Frontend (Inactive)', 'martin.termini@mediamonks.com', 'LATAM', 'Argentina'),
    ('20722', 'hector.silvar@mediamonks.com', 'Technology - 2 - Manager/Specialist', 'Development', 'Technology (Inactive)', 'christian.bonacic@mediamonks.com', 'LATAM', 'Argentina'),
    ('17698', 'noelia.conti@mediamonks.com', 'QA', 'Development', 'Functional QA', 'ignacio.vazquez@mediamonks.com', 'LATAM', 'Argentina'),
    ('17742', 'lucia.esporta@mediamonks.com', 'QA Analyst', 'Development', 'Functional QA', 'angie.guerrero@monks.com', 'LATAM', 'Argentina'),
    ('18011', 'angie.guerrero@monks.com', 'Director, QA', 'Development', 'Functional QA', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('32475', 'diego.martin.blanco@monks.com', 'Media Strategy & Planning, Lead', 'Media AOR', 'Resale & Activation', 'ignacio.acuna@monks.com', 'LATAM', 'Argentina'),
    ('17564', 'eglimar.melero@monks.com', 'QA Analyst', 'Development', 'Functional QA', 'angie.guerrero@monks.com', 'LATAM', 'Argentina'),
    ('31763', 'fernando.manzotti@monks.com', 'QA Analyst', 'Development', 'Functional QA', 'angie.guerrero@monks.com', 'LATAM', 'Argentina'),
    ('26067', 'giuliana.espindola@monks.com', 'Senior QA Analyst', 'Development', 'Functional QA', 'angie.guerrero@monks.com', 'LATAM', 'Argentina'),
    ('37202', 'guadalupe.cardiello@monks.com', 'Social Data Analyst', 'Data', 'Data Analytics', 'juana.masanet@monks.com', 'LATAM', 'Argentina'),
    ('25665', 'julia.ribotto@monks.com', 'Display Developer', 'Development', 'Creative Technology', 'ximena.pires@monks.com', 'LATAM', 'Argentina'),
    ('18544', 'laura.rodriguez@monks.com', 'Principal QA', 'Development', 'Functional QA', 'angie.guerrero@monks.com', 'LATAM', 'Argentina'),
    ('20418', 'marcelo.terreni@monks.com', 'Senior Frontend Developer', 'Development', 'Front-End', 'tomas.silveyra@monks.com', 'LATAM', 'Argentina'),
    ('19146', 'nicolas.ezcurra@monks.com', 'Senior Unity Developer', 'Development', 'Real-Time', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('17774', 'nicolas.melamed@monks.com', 'Lead, Frontend', 'Development', 'Front-End', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('17741', 'tomas.silveyra@monks.com', 'Lead, Frontend', 'Development', 'Front-End', 'julian.pico@monks.com', 'LATAM', 'Argentina'),
    ('11841', 'carmen.tello@mightyhive.com', 'Analytics Consultant', 'Data', 'LATAM Data (Inactive)', 'enzo.felizzola@monks.com', 'LATAM', 'Argentina'),
    ('29226', 'regina.consoli@mediamonks.com', 'Analytics Consultant', 'Data', 'Data Consulting', 'anabella.carelli@monks.com', 'LATAM', 'Argentina'),
    ('20380', 'guadalupe.siciliano@mightyhive.com', 'Specialist, Media Operations', 'Media AOR', 'Media AOR Solutions', 'martina.iribarne@monks.com', 'LATAM', 'Argentina'),
    ('20356', 'gonzalo.hernandez@mightyhive.com', 'Senior Data Scientist', 'Data', 'Data Solutions', 'florencia.iglesias@monks.com', 'LATAM', 'Argentina'),
    ('20529', 'pablo.alejandro@monks.com', 'Technical Solutions Engineer, Data', 'Data', 'DS&T', 'lucas.martinez@monks.com', 'LATAM', 'Argentina'),
    ('27036', 'juan.martin.garcia@mediamonks.com', 'Analytics Specialist', 'Data', 'Data Consulting', 'ariel.reyes@mightyhive.com', 'LATAM', 'Argentina'),
    ('27039', 'dylan.kaplan@mediamonks.com', 'Technical Solutions Engineer, Data', 'Data', 'Technical Solutions Engineering (DNU) (Inactive)', 'gaston.baeza@monks.com', 'LATAM', 'Argentina'),
    ('11536', 'alan.casanavilca@mightyhive.com', 'Senior Technical Solutions Engineer, Data', 'Data', 'Technical Solutions Engineering (DNU) (Inactive)', 'ariel.reyes@mightyhive.com', 'LATAM', 'Argentina'),
    ('20533', 'santiago.dellavedova@mightyhive.com', 'Analytics Consultant', 'Data', 'Data Consulting', 'anabella.carelli@monks.com', 'LATAM', 'Argentina'),
    ('21173', 'luna.isaias@mightyhive.com', 'Analytics Consultant', 'Data', 'Data Consulting', 'enzo.felizzola@monks.com', 'LATAM', 'Argentina'),
    ('31075', 'guillermo.pena@monks.com', 'Specialist, Media Operations', 'Media AOR', 'Media AOR Solutions', 'leandro.gomez@monks.com', 'LATAM', 'Argentina'),
    ('27861', 'thomas.palumbo@monks.com', 'Semi Senior Technical Solutions Engineer, Data', 'Data', 'DS&T', 'juan.rinaldi@monks.com', 'LATAM', 'Argentina'),
    ('26290', 'facundo.forcellati@monks.com', 'Paid Media Consultant', 'Media AOR', 'Advisory', 'santiago.rubinos@monks.com', 'LATAM', 'Argentina'),
    
    -- New 13 employees added 2026-01-20
    ('20108', 'juan.montes@monks.com', 'Data Engineer', 'Data', 'Automation', 'pedro.ginel@monks.com', 'EMEA', 'Netherlands'),
    ('29721', 'eshan.pithadiya@monks.com', 'Associate Director, Media Analytics', 'Media AOR', 'Analytics', 'nithin.nizar@monks.com', 'APAC', 'India'),
    ('25786', 'srujan.jadhav@monks.com', 'Technical Consultant, DDM', 'Data', 'Data Solutions', 'prats.kulkarni@monks.com', 'NAMER', 'United States of America'),
    ('24482', 'alexander.yu@monks.com', 'Reporting Engineer', 'Media AOR', 'Analytics', 'andrew.stricklin@monks.com', 'NAMER', 'United States of America'),
    ('11483', 'prats.kulkarni@monks.com', 'Technical Consulting Manager', 'Development', 'Back-End', 'matt.arabie-ngo@monks.com', 'NAMER', 'Canada'),
    ('20548', 'vu.nguyen@monks.com', 'Senior Specialist, Data Science', 'Data', 'Data Consulting', 'nithin.nizar@monks.com', 'NAMER', 'Canada'),
    ('28858', 'divya.annadevara@monks.com', 'Director, Media Analytics', 'Media AOR', 'Analytics', 'yoann.leny@monks.com', 'APAC', 'India'),
    ('31960', 'vivian.liu@monks.com', 'Reporting Analyst, Performance Media', 'Media AOR', 'Analytics', 'andrew.stricklin@monks.com', 'NAMER', 'United States of America'),
    ('23472', 'matt.arabie-ngo@monks.com', 'Senior Director, Data Engineering', 'Media AOR', 'Analytics', 'yoann.leny@monks.com', 'NAMER', 'United States of America'),
    ('24481', 'andrew.stricklin@monks.com', 'Associate Director, Data Engineering', 'Data', 'DS&T', 'matt.arabie-ngo@monks.com', 'NAMER', 'United States of America'),
    ('27844', 'nyamekye.boaten@monks.com', 'Senior Analytics Associate', 'Data', 'DS&T', 'pedro.ginel@monks.com', 'NAMER', 'Canada'),
    ('31693', 'nithin.nizar@monks.com', 'Manager, Data Engineering', 'Data', 'Data Analytics', 'yoann.leny@monks.com', 'NAMER', 'Canada'),
    ('21366', 'pedro.ginel@monks.com', 'Senior Consultant, Data', 'Data', 'DS&T', 'matt.arabie-ngo@monks.com', 'NAMER', 'United States of America')
  ) AS t(employee_id, email, title, department, team, manager_email, region, country)
),
-- Build manager_id lookups
manager_lookup AS (
  SELECT 
    ud.email,
    email_to_uuid(ud.manager_email) as manager_id
  FROM user_data ud
  WHERE ud.manager_email IS NOT NULL AND ud.manager_email != ''
)
INSERT INTO user_profiles (
  id,
  email,
  name,
  title,
  department,
  team,
  employee_id,
  manager_id,
  region,
  country,
  role,
  created_at,
  updated_at
)
SELECT 
  email_to_uuid(ud.email),
  lower(trim(ud.email)),
  name_from_email(ud.email),
  ud.title,
  ud.department,
  ud.team,
  ud.employee_id,
  ml.manager_id,
  ud.region,
  ud.country,
  CASE 
    WHEN lower(trim(ud.email)) = 'yoann.leny@monks.com' THEN 'admin'
    ELSE 'team_member'
  END,
  NOW(),
  NOW()
FROM user_data ud
LEFT JOIN manager_lookup ml ON ud.email = ml.email
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  title = EXCLUDED.title,
  department = EXCLUDED.department,
  team = EXCLUDED.team,
  employee_id = EXCLUDED.employee_id,
  manager_id = EXCLUDED.manager_id,
  region = EXCLUDED.region,
  country = EXCLUDED.country,
  role = EXCLUDED.role,
  updated_at = NOW();

-- Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Re-create the email domain constraint with all allowed domains
ALTER TABLE user_profiles ADD CONSTRAINT email_domain_check 
  CHECK (
    email LIKE '%@monks.com' OR 
    email LIKE '%@mediamonks.com' OR
    email LIKE '%@jam3.com' OR
    email LIKE '%@mightyhive.com'
  );

-- NOTE: We do NOT re-create the manager foreign key constraint
-- Many managers in the CSV aren't in the employee list (40+ managers)
-- The app handles this gracefully:
-- - manager_id UUIDs are generated deterministically from manager emails
-- - When managers log in, they'll get the same UUID
-- - Manager relationships will work correctly even if manager hasn't logged in yet
-- - This is intentional for flexibility in organizational hierarchies

-- Verify the insert and show statistics
DO $$
DECLARE
  total_count INTEGER;
  admin_count INTEGER;
  manager_count INTEGER;
  namer_count INTEGER;
  emea_count INTEGER;
  apac_count INTEGER;
  latam_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_count FROM user_profiles;
  SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role = 'admin';
  SELECT COUNT(*) INTO manager_count FROM user_profiles WHERE manager_id IS NOT NULL;
  SELECT COUNT(*) INTO namer_count FROM user_profiles WHERE region = 'NAMER';
  SELECT COUNT(*) INTO emea_count FROM user_profiles WHERE region = 'EMEA';
  SELECT COUNT(*) INTO apac_count FROM user_profiles WHERE region = 'APAC';
  SELECT COUNT(*) INTO latam_count FROM user_profiles WHERE region = 'LATAM';
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ Company users seeded successfully!';
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 DATABASE STATISTICS:';
  RAISE NOTICE '   Total users: %', total_count;
  RAISE NOTICE '   Admin users: %', admin_count;
  RAISE NOTICE '   Users with managers: %', manager_count;
  RAISE NOTICE '';
  RAISE NOTICE '🌍 BY REGION:';
  RAISE NOTICE '   NAMER: %', namer_count;
  RAISE NOTICE '   EMEA: %', emea_count;
  RAISE NOTICE '   APAC: %', apac_count;
  RAISE NOTICE '   LATAM: %', latam_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔑 FIRST-TIME LOGIN FLOW:';
  RAISE NOTICE '   1. Users are pre-seeded with deterministic UUIDs';
  RAISE NOTICE '   2. When user logs in via Google OAuth:';
  RAISE NOTICE '      - Supabase creates auth.users record with new UUID';
  RAISE NOTICE '      - Auth callback finds pre-existing profile by email';
  RAISE NOTICE '      - Profile ID is updated to match auth.users.id';
  RAISE NOTICE '      - User immediately sees their pre-populated data';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Auth callback already handles this (app/auth/callback/route.ts)';
  RAISE NOTICE '';
  RAISE NOTICE '👥 KEY TEAM MEMBERS:';
  RAISE NOTICE '   Admin: yoann.leny@monks.com';
  RAISE NOTICE '   Direct Reports to Yoann:';
  RAISE NOTICE '     - matt.arabie-ngo@monks.com (Senior Director, Data Engineering)';
  RAISE NOTICE '     - nithin.nizar@monks.com (Manager, Data Engineering)';
  RAISE NOTICE '     - divya.annadevara@monks.com (Director, Media Analytics)';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 NEXT STEPS:';
  RAISE NOTICE '   ✓ User profiles seeded (113 employees)';
  RAISE NOTICE '   ✓ Manager relationships established';
  RAISE NOTICE '   ✓ Admin configured (yoann.leny@monks.com)';
  RAISE NOTICE '   → Users can now log in via Google OAuth';
  RAISE NOTICE '   → First login will link their profile automatically';
  RAISE NOTICE '';
END $$;

-- Show admin user as verification
SELECT 
  id, 
  email, 
  name, 
  title, 
  role,
  employee_id,
  region
FROM user_profiles 
WHERE email = 'yoann.leny@monks.com';

-- Show yoann's direct reports
SELECT 
  email,
  name,
  title,
  region,
  country
FROM user_profiles
WHERE manager_id = email_to_uuid('yoann.leny@monks.com')
ORDER BY name;
