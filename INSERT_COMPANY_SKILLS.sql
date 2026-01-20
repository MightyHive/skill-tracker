-- ============================================================================
-- CUSTOM SKILLS CATALOG - Insert Complete Company Skill List
-- ============================================================================
-- This script adds your company's specific skills catalog
-- Organized by category with detailed descriptions
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Clear existing skills if you want a fresh start (OPTIONAL - uncomment if needed)
-- DELETE FROM user_skills;  -- Remove all user skill assignments first
-- DELETE FROM skill_catalog;  -- Then remove all skills

-- Insert all company skills
INSERT INTO skill_catalog (name, category, description) VALUES

-- ============================================================================
-- PROJECT MANAGEMENT (22 skills)
-- ============================================================================
('Agile – Kanplan', 'Project Management', 'Specialized Jira feature combining Kanban flexibility with Scrum's backlog planning.'),
('Jira Setup & Maintenance', 'Project Management', 'Configuring workflows, custom fields, and automation rules for team productivity.'),
('Confluence Setup & Maintenance', 'Project Management', 'Managing spaces, templates, and permissions for centralized team knowledge.'),
('Asana Setup & Maintenance', 'Project Management', 'Designing project boards and portfolios for cross-functional task tracking.'),
('Change Management', 'Project Management', 'Driving organizational adoption of new processes or tools through structured transition.'),
('Change Implementation Planning', 'Project Management', 'Developing the detailed roadmap and risk mitigation for deploying organizational changes.'),
('Scrum Master', 'Project Management', 'Facilitating ceremonies and removing blockers for Agile development teams.'),
('Availability Management', 'Project Management', 'Ensuring IT services meet agreed-upon uptime and reliability requirements.'),
('Capacity Management', 'Project Management', 'Predicting and balancing resource requirements against team velocity and budget.'),
('Contract Management', 'Project Management', 'Overseeing vendor agreements, renewals, and legal compliance within projects.'),
('Cost Management & Opt', 'Project Management', 'Tracking project budgets and identifying areas for efficiency and cost reduction.'),
('Deployment Management', 'Project Management', 'Coordinating the transition of software from development into live production.'),
('Incident Management', 'Project Management', 'Leading the response to service disruptions to restore normal operations quickly.'),
('Problem Management', 'Project Management', 'Identifying the root causes of recurring incidents to prevent future disruptions.'),
('Pre-Sales Demo', 'Project Management', 'Showcasing product value and technical alignment to prospective clients.'),
('Project Planning & Tracking', 'Project Management', 'Defining milestones, dependencies, and reporting on progress via documentation.'),
('Quality Management', 'Project Management', 'Ensuring deliverables meet specific technical standards and stakeholder expectations.'),
('Relationship Management', 'Project Management', 'Maintaining high-level stakeholder engagement and satisfaction across the lifecycle.'),
('Release Management', 'Project Management', 'Planning and controlling the build, test, and deployment of software releases.'),
('Requirements Definition', 'Project Management', 'Translating business needs into clear, actionable technical specifications.'),
('Service Level Management', 'Project Management', 'Negotiating and monitoring SLAs to ensure service quality meets expectations.'),
('Workflow Processes', 'Project Management', 'Designing and optimizing the end-to-end logic of how work moves through a team.'),
('AI Project Governance', 'Project Management', 'Managing the ethical, legal, and safety frameworks for AI-driven projects.'),
('Product-Led Growth (PLG)', 'Project Management', 'Using product usage data to drive acquisition and expansion strategies.'),

-- ============================================================================
-- WEB ANALYTICS (23 skills)
-- ============================================================================
('Adobe Analytics', 'Web Analytics', 'Enterprise-level web tracking and deep behavioral analysis within the Adobe stack.'),
('Adobe Campaign', 'Web Analytics', 'Orchestrating cross-channel marketing campaigns based on customer data.'),
('Adobe Experience Manager (AEM)', 'Web Analytics', 'Managing content and assets for personalized digital experiences.'),
('Adobe Target', 'Web Analytics', 'Advanced A/B testing and AI-driven personalization for web and mobile.'),
('Amplitude', 'Web Analytics', 'Product analytics platform focused on user retention and behavioral cohorts.'),
('BlueConic', 'Web Analytics', 'Pure-play Customer Data Platform (CDP) for unifying first-party data.'),
('Google Analytics 360', 'Web Analytics', 'The enterprise version of Google Analytics with advanced BigQuery integration.'),
('Google Analytics 4 (GA4)', 'Web Analytics', 'The modern event-based tracking standard for web and app measurement.'),
('Google Tag Manager (GTM)', 'Web Analytics', 'Managing tracking pixels and scripts without direct code deployments.'),
('Server-Side GTM', 'Web Analytics', 'Moving tag processing to a private server for better privacy and performance.'),
('Heap', 'Web Analytics', 'Auto-capture analytics that records every user interaction without manual tagging.'),
('Lytics / mParticle', 'Web Analytics', 'Real-time CDPs used for orchestrating data across the marketing stack.'),
('Piwik PRO', 'Web Analytics', 'Privacy-first analytics platform often used as an alternative to Google.'),
('Segment.io (CDP)', 'Web Analytics', 'API-first data platform for routing customer events to hundreds of tools.'),
('Snowplow', 'Web Analytics', 'Infrastructure for building custom, high-definition behavioral data pipelines.'),
('Tealium CDP & Tag Mgmt', 'Web Analytics', 'Enterprise solution for managing tags and unifying real-time customer data.'),
('Treasure Data CDP', 'Web Analytics', 'Large-scale CDP for unifying data across marketing, service, and sales.'),
('Appsflyer', 'Web Analytics', 'Mobile attribution and marketing analytics for app install tracking.'),
('Hotjar', 'Web Analytics', 'Visualizing user behavior through heatmaps and session recordings.'),
('Firebase Cloud Messaging', 'Web Analytics', 'Managing push notifications and app engagement via Firebase.'),
('Ads Data Hub (ADH)', 'Web Analytics', 'Privacy-safe query environment for analyzing Google ad campaign data.'),
('Clean Room Analytics', 'Web Analytics', 'Analyzing sensitive data in secure environments (Snowflake/BigQuery clean rooms).'),

-- ============================================================================
-- SOLUTION ENGINEER (19 skills)
-- ============================================================================
('Arch. Diagramming', 'Solution Engineer', 'Visualizing complex system flows using tools like Lucidchart, Miro, or Visio.'),
('Big Data Streaming Arch', 'Solution Engineer', 'Designing systems for real-time data flow (Kafka, Flink, Spark Streaming).'),
('Hybrid & On-Prem Arch', 'Solution Engineer', 'Building architectures that span local data centers and public clouds.'),
('IoT Architecture', 'Solution Engineer', 'Designing systems for connecting and managing millions of hardware devices.'),
('Caching (Redis/Memcached)', 'Solution Engineer', 'Optimizing application speed by storing frequently accessed data in memory.'),
('CI & CD Pipelines', 'Solution Engineer', 'Automating the building, testing, and deployment of code via Jenkins/GitHub Actions.'),
('Compliance (GDPR/HIPAA)', 'Solution Engineer', 'Ensuring technical systems meet legal standards for data privacy and security.'),
('Compliance (PCI DSS/SOC2)', 'Solution Engineer', 'Architecting for high-security standards in payments and enterprise data.'),
('Config Mgmt (Ansible/Chef)', 'Solution Engineer', 'Automating the configuration and state management of server infrastructure.'),
('Disaster Recovery (DR)', 'Solution Engineer', 'Implementing strategies like "Pilot Light" or "Warm Standby" for system resilience.'),
('Docker & Containers', 'Solution Engineer', 'Packaging applications with their dependencies for consistent deployment.'),
('Kubernetes (K8s)', 'Solution Engineer', 'Orchestrating and scaling containerized workloads across cloud clusters.'),
('IaC (Terraform/Pulumi)', 'Solution Engineer', 'Managing cloud infrastructure through code rather than manual consoles.'),
('CloudFormation', 'Solution Engineer', 'AWS-native service for defining and provisioning cloud resources.'),
('Logging (CloudWatch/ELK)', 'Solution Engineer', 'Monitoring system health and errors through centralized log management.'),
('Networking (VPC/Subnets)', 'Solution Engineer', 'Designing secure cloud networks, including NAT, DNS, and Load Balancers.'),
('Security (IAM & RBAC)', 'Solution Engineer', 'Managing user identities and fine-grained access permissions.'),
('Security (Encryption/KMS)', 'Solution Engineer', 'Protecting data at rest and in transit using cryptographic keys and HSMs.'),
('SSO, SAML & IdPs', 'Solution Engineer', 'Implementing Single Sign-On and identity federation (Okta, Azure AD).'),
('FinOps & Cost Opt', 'Solution Engineer', 'Managing and optimizing the financial cost of cloud consumption.'),
('Zero Trust Security', 'Solution Engineer', 'Security framework requiring strict verification for every user and device.'),

-- ============================================================================
-- DATA ENGINEER (30 skills)
-- ============================================================================
('Amazon Marketing Cloud', 'Data Engineer', 'Clean room environment for analyzing holistic Amazon advertising data.'),
('Apache Hadoop Ecosystem', 'Data Engineer', 'Distributed storage and processing of massive datasets across clusters.'),
('Apache Kafka', 'Data Engineer', 'Distributed event streaming platform for high-performance data pipelines.'),
('Apache Spark', 'Data Engineer', 'Unified engine for large-scale data processing and machine learning.'),
('AWS Glue', 'Data Engineer', 'Serverless data integration service for discovery and ETL.'),
('AWS Kinesis & SQS', 'Data Engineer', 'Real-time data streaming and message queuing services on AWS.'),
('AWS Redshift', 'Data Engineer', 'Fully managed, petabyte-scale data warehouse in the cloud.'),
('Snowflake Architecture', 'Data Engineer', 'Designing and optimizing data storage and compute in the Snowflake Cloud.'),
('BigQuery Architecture', 'Data Engineer', 'Building high-performance analytical systems on Google's serverless warehouse.'),
('Firebolt Architecture', 'Data Engineer', 'Optimizing cloud data warehousing for extreme speed and efficiency.'),
('dbt (Admin/Setup)', 'Data Engineer', 'Managing the data transformation layer using modular SQL and version control.'),
('dbt Mesh & Governance', 'Data Engineer', 'Coordinating complex dbt projects across multiple teams and domains.'),
('Conceptual Data Modeling', 'Data Engineer', 'Designing high-level business data structures (CDM/ERD).'),
('Data Lake/Warehouse Design', 'Data Engineer', 'Architecting modern storage strategies for structured and unstructured data.'),
('Data Catalog & Lineage', 'Data Engineer', 'Implementing tools (Collibra, Alation) to track data meaning and origins.'),
('DBs: SQL & NoSQL', 'Data Engineer', 'Expertise in relational (MySQL) and non-relational (MongoDB) databases.'),
('DWH: Kimball/Data Vault', 'Data Engineer', 'Mastery of specific warehouse design methodologies for analytics.'),
('DWH: Performance Opt', 'Data Engineer', 'Tuning queries, indexing, and partitioning for fast data retrieval.'),
('ETL: Custom SQL/Pipelines', 'Data Engineer', 'Writing bespoke code to move and transform data between systems.'),
('ETL Tools (Talend/Matillion)', 'Data Engineer', 'Using GUI-based or cloud-native tools for data integration.'),
('ETL Tools (Fivetran/Stitch)', 'Data Engineer', 'Managing automated "no-code" ingestion from SaaS APIs.'),
('GCP Dataflow & Pub/Sub', 'Data Engineer', 'Google Cloud services for stream and batch processing and messaging.'),
('Orchestration (Airflow)', 'Data Engineer', 'Managing complex task dependencies and schedules for data workflows.'),
('Orchestration (Dagster)', 'Data Engineer', 'Asset-based orchestration for modern, testable data pipelines.'),
('Vector Databases', 'Data Engineer', 'Managing high-dimensional data for AI and LLM applications (Pinecone).'),
('Data Contracts', 'Data Engineer', 'Enforcing strict data quality standards between producers and consumers.'),

-- ============================================================================
-- PROGRAMMING (30 skills)
-- ============================================================================
('Prompt Engineering', 'Programming', 'Designing and optimizing inputs for AI models to ensure reliable outputs.'),
('LLM App Dev (LangChain)', 'Programming', 'Building applications that leverage Large Language Models and external data.'),
('BE - NodeJS / FastAPI', 'Programming', 'Building high-performance backend services and APIs.'),
('BE - Python / Go', 'Programming', 'Developing scalable server-side logic and data processing tools.'),
('BE - Java / Spring Boot', 'Programming', 'Enterprise-grade backend development for robust applications.'),
('FE - React / Next.js', 'Programming', 'Modern frontend development with a focus on performance and SEO.'),
('FE - Vue / Angular', 'Programming', 'Building interactive user interfaces using popular JS frameworks.'),
('FE - CSS / Animation', 'Programming', 'Styling and creating fluid, performant user experiences.'),
('Mobile - iOS & Android', 'Programming', 'Native mobile application development using Swift, Kotlin, or Java.'),
('Mobile - React Native', 'Programming', 'Building cross-platform mobile apps using web technologies.'),
('Lang - TypeScript', 'Programming', 'Adding type safety to JavaScript for large-scale application stability.'),
('Lang - Rust', 'Programming', 'High-performance, memory-safe systems programming for modern tools.'),
('Lang - C# / .NET', 'Programming', 'Building diverse applications within the Microsoft ecosystem.'),
('AI - PyTorch / TensorFlow', 'Programming', 'Deep learning frameworks for building and training neural networks.'),
('AI - Scikit-learn', 'Programming', 'Classical machine learning library for predictive data analysis.'),
('AutoML & Transfer Learning', 'Programming', 'Using automated tools and pre-trained models to speed up AI development.'),
('Vertex AI (GCP ML)', 'Programming', 'Google's unified platform for managing the entire ML lifecycle.'),
('AWS SageMaker', 'Programming', 'Fully managed service to build, train, and deploy machine learning models.'),
('MLOps (MLFlow)', 'Programming', 'Managing the versioning, tracking, and deployment of ML models.'),
('Concepts - Deep Learning', 'Programming', 'Understanding neural nets, overfitting, and gradient descent.'),
('Concepts - Feature Eng.', 'Programming', 'Selecting and transforming variables to improve model performance.'),
('Data Visualization (D3.js)', 'Programming', 'Creating custom, highly interactive data visualizations with code.'),
('Datavis - AG Grid / Amcharts', 'Programming', 'Implementing advanced data tables and charts in web applications.'),

-- ============================================================================
-- SALESFORCE (9 skills)
-- ============================================================================
('SFMC Personalization', 'Salesforce', 'Delivering real-time, personalized experiences (formerly Interaction Studio).'),
('SFMC Data Cloud', 'Salesforce', 'Unifying customer data into a single profile within Salesforce.'),
('SFMC Intelligence', 'Salesforce', 'Advanced marketing analytics and dashboarding (formerly Datorama).'),
('SFMC Advertising Studio', 'Salesforce', 'Syncing CRM data with ad platforms for targeted audience segments.'),
('SFMC Email Studio', 'Salesforce', 'Building, testing, and sending complex email marketing campaigns.'),
('SFMC Mobile Studio', 'Salesforce', 'Managing SMS, push notifications, and mobile messaging.'),
('AMPScript & SSJS', 'Salesforce', 'Specialized scripting languages for dynamic content in Salesforce emails.'),
('Salesforce Flow', 'Salesforce', 'Building complex automation and logic without writing Apex code.'),
('GA360 Connector', 'Salesforce', 'Integrating Google Analytics data directly into the Salesforce ecosystem.'),

-- ============================================================================
-- DATA VISUALIZATION (10 skills)
-- ============================================================================
('Tableau Desktop & Server', 'Data Visualization', 'Building and sharing complex, interactive business intelligence dashboards.'),
('Tableau Pulse', 'Data Visualization', 'AI-driven insights delivered automatically via natural language.'),
('Power BI & Microsoft Fabric', 'Data Visualization', 'End-to-end analytics platform within the Microsoft ecosystem.'),
('Looker (LookML)', 'Data Visualization', 'Defining centralized business logic as code for data consistency.'),
('Looker Studio', 'Data Visualization', 'Rapidly building and sharing reports from Google data (formerly Google Data Studio).'),
('QlikSense / QlikView', 'Data Visualization', 'Associative data engine for exploring complex relationships in data.'),
('SiSense / SAP Analytics', 'Data Visualization', 'Enterprise BI tools for embedded analytics and cloud reporting.'),
('Storytelling with Data', 'Data Visualization', 'The ability to translate visual charts into actionable business narratives.'),
('DOMO', 'Data Visualization', 'Cloud-based platform for integrating data and building real-time dashboards.'),

-- ============================================================================
-- MEDIA PLATFORM (40 skills)
-- ============================================================================
('Google Ads (Search/PMax)', 'Media Platform', 'Mastery of Search, Display, and Performance Max campaigns using AI-driven bidding.'),
('Microsoft Ads', 'Media Platform', 'Managing search campaigns across Bing, Yahoo, and DuckDuckGo, including LinkedIn profile targeting.'),
('Apple Search Ads (ASA)', 'Media Platform', 'Optimizing app visibility and downloads directly within the App Store ecosystem.'),
('Google Search Console', 'Media Platform', 'Monitoring site health, indexing, and organic search performance data.'),
('Meta (Facebook/Instagram)', 'Media Platform', 'Managing full-funnel campaigns across FB, IG, and Reels using Advantage+ creative tools.'),
('X (formerly Twitter)', 'Media Platform', 'Real-time trend targeting and community-based advertising on the X platform.'),
('TikTok Ads Manager', 'Media Platform', 'Short-form video advertising, creator marketplace integration, and Spark Ads.'),
('Snapchat Ads', 'Media Platform', 'AR Lens advertising and vertical video targeting for Gen Z and Millennial audiences.'),
('LinkedIn Ads', 'Media Platform', 'B2B lead generation, sponsored content, and account-based marketing (ABM) targeting.'),
('Reddit Ads', 'Media Platform', 'Niche community targeting and "Ask Me Anything" (AMA) promoted content.'),
('Quora Ads', 'Media Platform', 'Intent-based advertising targeting users researching specific topics and questions.'),
('DV360 (Display & Video 360)', 'Media Platform', 'Google's enterprise DSP for managing programmatic display, video, and CTV buys.'),
('CM360 (Campaign Manager)', 'Media Platform', 'Centralized ad serving, tracking, and attribution across multiple digital channels.'),
('The Trade Desk (TTD)', 'Media Platform', 'Leading independent DSP for data-driven programmatic buying across the open internet.'),
('Teads', 'Media Platform', 'Specialized outstream video and high-impact display advertising in premium editorial content.'),
('Amazon Advertising', 'Media Platform', 'Managing SP, SB, and SD ads within the Amazon ecosystem and via Amazon DSP.'),
('Uber / Instacart Ads', 'Media Platform', 'Leveraging first-party delivery data for high-intent retail media placement.'),
('Walmart / Target (RMNs)', 'Media Platform', 'Advertising within Retail Media Networks using shopper loyalty data.'),
('Spotify Ads', 'Media Platform', 'Digital audio advertising, podcast sponsorships, and video takeovers.'),
('Brave Ads', 'Media Platform', 'Privacy-respecting advertising delivered directly to users of the Brave browser.'),
('Connected TV (CTV/OTT)', 'Media Platform', 'Buying and measuring ads on streaming services (Hulu, Netflix, Disney+).'),
('GA4 Media Attribution', 'Media Platform', 'Using Google Analytics 4 for cross-channel attribution and data-driven modeling.'),
('Amplitude / Mixpanel', 'Media Platform', 'Behavioral tracking to measure how media traffic converts within the product.'),
('Appsflyer / Branch', 'Media Platform', 'Deep-linking and mobile app attribution (MMP) for tracking installs and in-app events.'),
('Adobe Analytics', 'Media Platform', 'Enterprise-grade web and media analytics for deep-dive customer journey mapping.'),
('MOAT / IAS / DoubleVerify', 'Media Platform', 'Measuring viewability, brand safety, and invalid traffic (IVT) across media buys.'),
('Lunio / ClickCease', 'Media Platform', 'Protecting ad spend by detecting and blocking bot traffic and click fraud in real-time.'),
('Coindesk / Blockworks', 'Media Platform', 'Strategic media placements within leading blockchain and web3 news publications.'),
('The Block / Decrypt', 'Media Platform', 'Targeting high-net-worth and tech-savvy audiences in the crypto ecosystem.'),
('Milk Road / TLDR', 'Media Platform', 'Sponsoring high-growth, curated newsletters to reach specific professional niches.'),
('WSJ / Financial Times', 'Media Platform', 'Direct and programmatic high-impact placements in top-tier financial journalism.'),
('Vox / Premium Editorial', 'Media Platform', 'Contextual advertising and custom content partnerships with high-authority publishers.'),
('Marketing Clean Rooms', 'Media Platform', 'Analyzing media performance in secure environments (Amazon Marketing Cloud, Snowflake).'),
('Post-Cookie Tracking', 'Media Platform', 'Implementing Privacy Sandbox or ID solutions (UID 2.0) for measurement.')

ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Show summary by category
SELECT 
  category,
  COUNT(*) as skill_count
FROM skill_catalog
GROUP BY category
ORDER BY skill_count DESC, category;

-- Show total
SELECT 
  COUNT(*) as total_skills,
  COUNT(DISTINCT category) as total_categories
FROM skill_catalog;

-- Show a few examples from each category
SELECT 
  category,
  STRING_AGG(name, ', ' ORDER BY name) as sample_skills
FROM (
  SELECT 
    category,
    name,
    ROW_NUMBER() OVER (PARTITION BY category ORDER BY name) as rn
  FROM skill_catalog
) sub
WHERE rn <= 3
GROUP BY category
ORDER BY category;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
DECLARE
  skill_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO skill_count FROM skill_catalog;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ Skills Catalog Upload Complete!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total skills in catalog: %', skill_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Categories:';
  RAISE NOTICE '- Project Management';
  RAISE NOTICE '- Web Analytics';
  RAISE NOTICE '- Solution Engineer';
  RAISE NOTICE '- Data Engineer';
  RAISE NOTICE '- Programming';
  RAISE NOTICE '- Salesforce';
  RAISE NOTICE '- Data Visualization';
  RAISE NOTICE '- Media Platform';
  RAISE NOTICE '';
  RAISE NOTICE 'Users can now select these skills from their profile!';
  RAISE NOTICE '========================================';
END $$;
