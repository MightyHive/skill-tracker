-- ============================================================================
-- DATA RECOVERY: Re-seed Default Skills
-- ============================================================================
-- This restores the default skill catalog
-- User skill assignments are lost and need to be re-entered
-- ============================================================================

-- Check current skills
SELECT COUNT(*) FROM skill_catalog;

-- Insert default skills (this is the same seed data from migration)
INSERT INTO skill_catalog (name, category, description) VALUES

-- Frontend
('React', 'Frontend', 'JavaScript library for building user interfaces'),
('Next.js', 'Frontend', 'The React Framework for the Web'),
('Vue.js', 'Frontend', 'Progressive JavaScript framework'),
('Angular', 'Frontend', 'Platform for building web applications'),
('TypeScript', 'Frontend', 'Typed superset of JavaScript'),
('HTML5', 'Frontend', 'Modern HTML markup language'),
('CSS3', 'Frontend', 'Modern CSS styling'),
('JavaScript', 'Frontend', 'Core programming language for the web'),
('Svelte', 'Frontend', 'Compile-time framework'),
('React Native', 'Frontend', 'Framework for building native apps'),

-- Backend
('Node.js', 'Backend', 'JavaScript runtime built on Chrome V8'),
('Python', 'Backend', 'Interpreted, high-level programming language'),
('Java', 'Backend', 'Object-oriented programming language'),
('Go', 'Backend', 'Statically typed compiled language'),
('PHP', 'Backend', 'Server-side scripting language'),
('Ruby', 'Backend', 'Dynamic programming language'),
('.NET', 'Backend', 'Microsoft development platform'),
('Django', 'Backend', 'Python web framework'),
('FastAPI', 'Backend', 'Modern Python web framework'),
('Express.js', 'Backend', 'Node.js web framework'),

-- Database
('PostgreSQL', 'Database', 'Open source relational database'),
('MySQL', 'Database', 'Popular open source database'),
('MongoDB', 'Database', 'NoSQL document database'),
('Redis', 'Database', 'In-memory data store'),
('SQL Server', 'Database', 'Microsoft relational database'),
('Oracle', 'Database', 'Enterprise relational database'),
('Supabase', 'Database', 'Open source Firebase alternative'),
('DynamoDB', 'Database', 'AWS NoSQL database'),

-- Cloud & DevOps
('AWS', 'Cloud', 'Amazon Web Services cloud platform'),
('Azure', 'Cloud', 'Microsoft cloud platform'),
('Google Cloud', 'Cloud', 'Google cloud platform'),
('Docker', 'DevOps', 'Containerization platform'),
('Kubernetes', 'DevOps', 'Container orchestration'),
('CI/CD', 'DevOps', 'Continuous Integration/Deployment'),
('Terraform', 'DevOps', 'Infrastructure as Code'),
('GitHub Actions', 'DevOps', 'CI/CD automation'),

-- Design
('UI/UX Design', 'Design', 'User Interface and Experience Design'),
('Figma', 'Design', 'Collaborative interface design tool'),
('Adobe XD', 'Design', 'UI/UX design and prototyping tool'),
('Sketch', 'Design', 'Digital design toolkit'),
('Photoshop', 'Design', 'Image editing software'),
('Illustrator', 'Design', 'Vector graphics editor'),

-- Management & Business
('Project Management', 'Management', 'Planning and organization of resources'),
('Agile/Scrum', 'Management', 'Agile project management methodology'),
('Product Management', 'Management', 'Product strategy and execution'),
('Business Analysis', 'Management', 'Requirements and process analysis'),
('Data Analysis', 'Analytics', 'Data interpretation and insights'),
('Google Analytics', 'Analytics', 'Web analytics service'),

-- Mobile
('iOS Development', 'Mobile', 'Native iOS app development'),
('Android Development', 'Mobile', 'Native Android app development'),
('Flutter', 'Mobile', 'Cross-platform mobile framework'),
('Swift', 'Mobile', 'Programming language for iOS'),
('Kotlin', 'Mobile', 'Programming language for Android'),

-- Testing & Quality
('Unit Testing', 'Testing', 'Component-level testing'),
('Integration Testing', 'Testing', 'System integration testing'),
('QA Testing', 'Testing', 'Quality assurance testing'),
('Cypress', 'Testing', 'End-to-end testing framework'),
('Jest', 'Testing', 'JavaScript testing framework'),

-- Security
('Cybersecurity', 'Security', 'Information security practices'),
('Penetration Testing', 'Security', 'Security testing methodology'),
('OWASP', 'Security', 'Web application security'),

-- AI/ML
('Machine Learning', 'AI/ML', 'Artificial intelligence and ML'),
('TensorFlow', 'AI/ML', 'Machine learning framework'),
('PyTorch', 'AI/ML', 'Machine learning library'),
('Data Science', 'AI/ML', 'Data analysis and modeling')

ON CONFLICT (name) DO NOTHING;

-- Verify skills were added
SELECT 
  category,
  COUNT(*) as skill_count
FROM skill_catalog
GROUP BY category
ORDER BY category;

SELECT 
  COUNT(*) as total_skills,
  COUNT(DISTINCT category) as categories
FROM skill_catalog;

-- Show all skills
SELECT 
  name,
  category,
  description
FROM skill_catalog
ORDER BY category, name;
