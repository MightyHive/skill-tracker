
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase environment variables');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

const skills = [
    { name: "Agile – Kanplan", category: "Project Management", description: "Specialized Jira feature combining Kanban flexibility with Scrum's backlog planning." },
    { name: "Jira Setup & Maintenance", category: "Project Management", description: "Configuring workflows, custom fields, and automation rules for team productivity." },
    { name: "Confluence Setup & Maintenance", category: "Project Management", description: "Managing spaces, templates, and permissions for centralized team knowledge." },
    { name: "Asana Setup & Maintenance", category: "Project Management", description: "Designing project boards and portfolios for cross-functional task tracking." },
    { name: "Change Management", category: "Project Management", description: "Driving organizational adoption of new processes or tools through structured transition." },
    { name: "Change Implementation Planning", category: "Project Management", description: "Developing the detailed roadmap and risk mitigation for deploying organizational changes." },
    { name: "Scrum Master", category: "Project Management", description: "Facilitating ceremonies and removing blockers for Agile development teams." },
    { name: "Availability Management", category: "Project Management", description: "Ensuring IT services meet agreed-upon uptime and reliability requirements." },
    { name: "Capacity Management", category: "Project Management", description: "Predicting and balancing resource requirements against team velocity and budget." },
    { name: "Contract Management", category: "Project Management", description: "Overseeing vendor agreements, renewals, and legal compliance within projects." },
    { name: "Cost Management & Opt", category: "Project Management", description: "Tracking project budgets and identifying areas for efficiency and cost reduction." },
    { name: "Deployment Management", category: "Project Management", description: "Coordinating the transition of software from development into live production." },
    { name: "Incident Management", category: "Project Management", description: "Leading the response to service disruptions to restore normal operations quickly." },
    { name: "Problem Management", category: "Project Management", description: "Identifying the root causes of recurring incidents to prevent future disruptions." },
    { name: "Pre-Sales Demo", category: "Project Management", description: "Showcasing product value and technical alignment to prospective clients." },
    { name: "Project Planning & Tracking", category: "Project Management", description: "Defining milestones, dependencies, and reporting on progress via documentation." },
    { name: "Quality Management", category: "Project Management", description: "Ensuring deliverables meet specific technical standards and stakeholder expectations." },
    { name: "Relationship Management", category: "Project Management", description: "Maintaining high-level stakeholder engagement and satisfaction across the lifecycle." },
    { name: "Release Management", category: "Project Management", description: "Planning and controlling the build, test, and deployment of software releases." },
    { name: "Requirements Definition", category: "Project Management", description: "Translating business needs into clear, actionable technical specifications." },
    { name: "Service Level Management", category: "Project Management", description: "Negotiating and monitoring SLAs to ensure service quality meets expectations." },
    { name: "Workflow Processes", category: "Project Management", description: "Designing and optimizing the end-to-end logic of how work moves through a team." },
    { name: "AI Project Governance", category: "Project Management", description: "Managing the ethical, legal, and safety frameworks for AI-driven projects." },
    { name: "Product-Led Growth (PLG)", category: "Project Management", description: "Using product usage data to drive acquisition and expansion strategies." },
    { name: "Adobe Analytics", category: "Web Analytics", description: "Enterprise-level web tracking and deep behavioral analysis within the Adobe stack." },
    { name: "Adobe Campaign", category: "Web Analytics", description: "Orchestrating cross-channel marketing campaigns based on customer data." },
    { name: "Adobe Experience Manager (AEM)", category: "Web Analytics", description: "Managing content and assets for personalized digital experiences." },
    { name: "Adobe Target", category: "Web Analytics", description: "Advanced A/B testing and AI-driven personalization for web and mobile." },
    { name: "Amplitude", category: "Web Analytics", description: "Product analytics platform focused on user retention and behavioral cohorts." },
    { name: "BlueConic", category: "Web Analytics", description: "Pure-play Customer Data Platform (CDP) for unifying first-party data." },
    { name: "Google Analytics 360", category: "Web Analytics", description: "The enterprise version of Google Analytics with advanced BigQuery integration." },
    { name: "Google Analytics 4 (GA4)", category: "Web Analytics", description: "The modern event-based tracking standard for web and app measurement." },
    { name: "Google Tag Manager (GTM)", category: "Web Analytics", description: "Managing tracking pixels and scripts without direct code deployments." },
    { name: "Server-Side GTM", category: "Web Analytics", description: "Moving tag processing to a private server for better privacy and performance." },
    { name: "Heap", category: "Web Analytics", description: "Auto-capture analytics that records every user interaction without manual tagging." },
    { name: "Lytics / mParticle", category: "Web Analytics", description: "Real-time CDPs used for orchestrating data across the marketing stack." },
    { name: "Piwik PRO", category: "Web Analytics", description: "Privacy-first analytics platform often used as an alternative to Google." },
    { name: "Segment.io (CDP)", category: "Web Analytics", description: "API-first data platform for routing customer events to hundreds of tools." },
    { name: "Snowplow", category: "Web Analytics", description: "Infrastructure for building custom, high-definition behavioral data pipelines." },
    { name: "Tealium CDP & Tag Mgmt", category: "Web Analytics", description: "Enterprise solution for managing tags and unifying real-time customer data." },
    { name: "Treasure Data CDP", category: "Web Analytics", description: "Large-scale CDP for unifying data across marketing, service, and sales." },
    { name: "Appsflyer", category: "Web Analytics", description: "Mobile attribution and marketing analytics for app install tracking." },
    { name: "Hotjar", category: "Web Analytics", description: "Visualizing user behavior through heatmaps and session recordings." },
    { name: "Firebase Cloud Messaging", category: "Web Analytics", description: "Managing push notifications and app engagement via Firebase." },
    { name: "Ads Data Hub (ADH)", category: "Web Analytics", description: "Privacy-safe query environment for analyzing Google ad campaign data." },
    { name: "Clean Room Analytics", category: "Web Analytics", description: "Analyzing sensitive data in secure environments (Snowflake/BigQuery clean rooms)." },
    { name: "Arch. Diagramming", category: "Solution Engineer", description: "Visualizing complex system flows using tools like Lucidchart, Miro, or Visio." },
    { name: "Big Data Streaming Arch", category: "Solution Engineer", description: "Designing systems for real-time data flow (Kafka, Flink, Spark Streaming)." },
    { name: "Hybrid & On-Prem Arch", category: "Solution Engineer", description: "Building architectures that span local data centers and public clouds." },
    { name: "IoT Architecture", category: "Solution Engineer", description: "Designing systems for connecting and managing millions of hardware devices." },
    { name: "Caching (Redis/Memcached)", category: "Solution Engineer", description: "Optimizing application speed by storing frequently accessed data in memory." },
    { name: "CI & CD Pipelines", category: "Solution Engineer", description: "Automating the building, testing, and deployment of code via Jenkins/GitHub Actions." },
    { name: "Compliance (GDPR/HIPAA)", category: "Solution Engineer", description: "Ensuring technical systems meet legal standards for data privacy and security." },
    { name: "Compliance (PCI DSS/SOC2)", category: "Solution Engineer", description: "Architecting for high-security standards in payments and enterprise data." },
    { name: "Config Mgmt (Ansible/Chef)", category: "Solution Engineer", description: "Automating the configuration and state management of server infrastructure." },
    { name: "Disaster Recovery (DR)", category: "Solution Engineer", description: "Implementing strategies like 'Pilot Light' or 'Warm Standby' for system resilience." },
    { name: "Docker & Containers", category: "Solution Engineer", description: "Packaging applications with their dependencies for consistent deployment." },
    { name: "Kubernetes (K8s)", category: "Solution Engineer", description: "Orchestrating and scaling containerized workloads across cloud clusters." },
    { name: "IaC (Terraform/Pulumi)", category: "Solution Engineer", description: "Managing cloud infrastructure through code rather than manual consoles." },
    { name: "CloudFormation", category: "Solution Engineer", description: "AWS-native service for defining and provisioning cloud resources." },
    { name: "Logging (CloudWatch/ELK)", category: "Solution Engineer", description: "Monitoring system health and errors through centralized log management." },
    { name: "Networking (VPC/Subnets)", category: "Solution Engineer", description: "Designing secure cloud networks, including NAT, DNS, and Load Balancers." },
    { name: "Security (IAM & RBAC)", category: "Solution Engineer", description: "Managing user identities and fine-grained access permissions." },
    { name: "Security (Encryption/KMS)", category: "Solution Engineer", description: "Protecting data at rest and in transit using cryptographic keys and HSMs." },
    { name: "SSO, SAML & IdPs", category: "Solution Engineer", description: "Implementing Single Sign-On and identity federation (Okta, Azure AD)." },
    { name: "FinOps & Cost Opt", category: "Solution Engineer", description: "Managing and optimizing the financial cost of cloud consumption." },
    { name: "Zero Trust Security", category: "Solution Engineer", description: "Security framework requiring strict verification for every user and device." },
    { name: "Amazon Marketing Cloud", category: "Data Engineer", description: "Clean room environment for analyzing holistic Amazon advertising data." },
    { name: "Apache Hadoop Ecosystem", category: "Data Engineer", description: "Distributed storage and processing of massive datasets across clusters." },
    { name: "Apache Kafka", category: "Data Engineer", description: "Distributed event streaming platform for high-performance data pipelines." },
    { name: "Apache Spark", category: "Data Engineer", description: "Unified engine for large-scale data processing and machine learning." },
    { name: "AWS Glue", category: "Data Engineer", description: "Serverless data integration service for discovery and ETL." },
    { name: "AWS Kinesis & SQS", category: "Data Engineer", description: "Real-time data streaming and message queuing services on AWS." },
    { name: "AWS Redshift", category: "Data Engineer", description: "Fully managed, petabyte-scale data warehouse in the cloud." },
    { name: "Snowflake Architecture", category: "Data Engineer", description: "Designing and optimizing data storage and compute in the Snowflake Cloud." },
    { name: "BigQuery Architecture", category: "Data Engineer", description: "Building high-performance analytical systems on Google’s serverless warehouse." },
    { name: "Firebolt Architecture", category: "Data Engineer", description: "Optimizing cloud data warehousing for extreme speed and efficiency." },
    { name: "dbt (Admin/Setup)", category: "Data Engineer", description: "Managing the data transformation layer using modular SQL and version control." },
    { name: "dbt Mesh & Governance", category: "Data Engineer", description: "Coordinating complex dbt projects across multiple teams and domains." },
    { name: "Conceptual Data Modeling", category: "Data Engineer", description: "Designing high-level business data structures (CDM/ERD)." },
    { name: "Data Lake/Warehouse Design", category: "Data Engineer", description: "Architecting modern storage strategies for structured and unstructured data." },
    { name: "Data Catalog & Lineage", category: "Data Engineer", description: "Implementing tools (Collibra, Alation) to track data meaning and origins." },
    { name: "DBs: SQL & NoSQL", category: "Data Engineer", description: "Expertise in relational (MySQL) and non-relational (MongoDB) databases." },
    { name: "DWH: Kimball/Data Vault", category: "Data Engineer", description: "Mastery of specific warehouse design methodologies for analytics." },
    { name: "DWH: Performance Opt", category: "Data Engineer", description: "Tuning queries, indexing, and partitioning for fast data retrieval." },
    { name: "ETL: Custom SQL/Pipelines", category: "Data Engineer", description: "Writing bespoke code to move and transform data between systems." },
    { name: "ETL Tools (Talend/Matillion)", category: "Data Engineer", description: "Using GUI-based or cloud-native tools for data integration." },
    { name: "ETL Tools (Fivetran/Stitch)", category: "Data Engineer", description: "Managing automated 'no-code' ingestion from SaaS APIs." },
    { name: "GCP Dataflow & Pub/Sub", category: "Data Engineer", description: "Google Cloud services for stream and batch processing and messaging." },
    { name: "Orchestration (Airflow)", category: "Data Engineer", description: "Managing complex task dependencies and schedules for data workflows." },
    { name: "Orchestration (Dagster)", category: "Data Engineer", description: "Asset-based orchestration for modern, testable data pipelines." },
    { name: "Vector Databases", category: "Data Engineer", description: "Managing high-dimensional data for AI and LLM applications (Pinecone)." },
    { name: "Data Contracts", category: "Data Engineer", description: "Enforcing strict data quality standards between producers and consumers." },
    { name: "Prompt Engineering", category: "Programming", description: "Designing and optimizing inputs for AI models to ensure reliable outputs." },
    { name: "LLM App Dev (LangChain)", category: "Programming", description: "Building applications that leverage Large Language Models and external data." },
    { name: "BE - NodeJS / FastAPI", category: "Programming", description: "Building high-performance backend services and APIs." },
    { name: "BE - Python / Go", category: "Programming", description: "Developing scalable server-side logic and data processing tools." },
    { name: "BE - Java / Spring Boot", category: "Programming", description: "Enterprise-grade backend development for robust applications." },
    { name: "FE - React / Next.js", category: "Programming", description: "Modern frontend development with a focus on performance and SEO." },
    { name: "FE - Vue / Angular", category: "Programming", description: "Building interactive user interfaces using popular JS frameworks." },
    { name: "FE - CSS / Animation", category: "Programming", description: "Styling and creating fluid, performant user experiences." },
    { name: "Mobile - iOS & Android", category: "Programming", description: "Native mobile application development using Swift, Kotlin, or Java." },
    { name: "Mobile - React Native", category: "Programming", description: "Building cross-platform mobile apps using web technologies." },
    { name: "Lang - TypeScript", category: "Programming", description: "Adding type safety to JavaScript for large-scale application stability." },
    { name: "Lang - Rust", category: "Programming", description: "High-performance, memory-safe systems programming for modern tools." },
    { name: "Lang - C# / .NET", category: "Programming", description: "Building diverse applications within the Microsoft ecosystem." },
    { name: "AI - PyTorch / TensorFlow", category: "Programming", description: "Deep learning frameworks for building and training neural networks." },
    { name: "AI - Scikit-learn", category: "Programming", description: "Classical machine learning library for predictive data analysis." },
    { name: "AutoML & Transfer Learning", category: "Programming", description: "Using automated tools and pre-trained models to speed up AI development." },
    { name: "Vertex AI (GCP ML)", category: "Programming", description: "Google’s unified platform for managing the entire ML lifecycle." },
    { name: "AWS SageMaker", category: "Programming", description: "Fully managed service to build, train, and deploy machine learning models." },
    { name: "MLOps (MLFlow)", category: "Programming", description: "Managing the versioning, tracking, and deployment of ML models." },
    { name: "Concepts - Deep Learning", category: "Programming", description: "Understanding neural nets, overfitting, and gradient descent." },
    { name: "Concepts - Feature Eng.", category: "Programming", description: "Selecting and transforming variables to improve model performance." },
    { name: "Data Visualization (D3.js)", category: "Programming", description: "Creating custom, highly interactive data visualizations with code." },
    { name: "Datavis - AG Grid / Amcharts", category: "Programming", description: "Implementing advanced data tables and charts in web applications." },
    { name: "SFMC Personalization", category: "Salesforce", description: "Delivering real-time, personalized experiences (formerly Interaction Studio)." },
    { name: "SFMC Data Cloud", category: "Salesforce", description: "Unifying customer data into a single profile within Salesforce." },
    { name: "SFMC Intelligence", category: "Salesforce", description: "Advanced marketing analytics and dashboarding (formerly Datorama)." },
    { name: "SFMC Advertising Studio", category: "Salesforce", description: "Syncing CRM data with ad platforms for targeted audience segments." },
    { name: "SFMC Email Studio", category: "Salesforce", description: "Building, testing, and sending complex email marketing campaigns." },
    { name: "SFMC Mobile Studio", category: "Salesforce", description: "Managing SMS, push notifications, and mobile messaging." },
    { name: "AMPScript & SSJS", category: "Salesforce", description: "Specialized scripting languages for dynamic content in Salesforce emails." },
    { name: "Salesforce Flow", category: "Salesforce", description: "Building complex automation and logic without writing Apex code." },
    { name: "GA360 Connector", category: "Salesforce", description: "Integrating Google Analytics data directly into the Salesforce ecosystem." },
    { name: "Tableau Desktop & Server", category: "Data Visualization", description: "Building and sharing complex, interactive business intelligence dashboards." },
    { name: "Tableau Pulse", category: "Data Visualization", description: "AI-driven insights delivered automatically via natural language." },
    { name: "Power BI & Microsoft Fabric", category: "Data Visualization", description: "End-to-end analytics platform within the Microsoft ecosystem." },
    { name: "Looker (LookML)", category: "Data Visualization", description: "Defining centralized business logic as code for data consistency." },
    { name: "Looker Studio", category: "Data Visualization", description: "Rapidly building and sharing reports from Google data." },
    { name: "QlikSense / QlikView", category: "Data Visualization", description: "Associative data engine for exploring complex relationships in data." },
    { name: "SiSense / SAP Analytics", category: "Data Visualization", description: "Enterprise BI tools for embedded analytics and cloud reporting." },
    { name: "Storytelling with Data", category: "Data Visualization", description: "The ability to translate visual charts into actionable business narratives." },
    { name: "DOMO", category: "Data Visualization", description: "Cloud-based platform for integrating data and building real-time dashboards." },
    { name: "Google Ads (Search/PMax)", category: "Media", description: "Mastery of Search, Display, and Performance Max campaigns using AI-driven bidding." },
    { name: "Microsoft Ads", category: "Media", description: "Managing search campaigns across Bing, Yahoo, and DuckDuckGo, including LinkedIn profile targeting." },
    { name: "Apple Search Ads (ASA)", category: "Media", description: "Optimizing app visibility and downloads directly within the App Store ecosystem." },
    { name: "Google Search Console", category: "Media", description: "Monitoring site health, indexing, and organic search performance data." },
    { name: "Meta (Facebook/Instagram)", category: "Media", description: "Managing full-funnel campaigns across FB, IG, and Reels using Advantage+ creative tools." },
    { name: "X (formerly Twitter)", category: "Media", description: "Real-time trend targeting and community-based advertising on the X platform." },
    { name: "TikTok Ads Manager", category: "Media", description: "Short-form video advertising, creator marketplace integration, and Spark Ads." },
    { name: "Snapchat Ads", category: "Media", description: "AR Lens advertising and vertical video targeting for Gen Z and Millennial audiences." },
    { name: "LinkedIn Ads", category: "Media", description: "B2B lead generation, sponsored content, and account-based marketing (ABM) targeting." },
    { name: "Reddit Ads", category: "Media", description: "Niche community targeting and \"Ask Me Anything\" (AMA) promoted content." },
    { name: "Quora Ads", category: "Media", description: "Intent-based advertising targeting users researching specific topics and questions." },
    { name: "DV360 (Display & Video 360)", category: "Media", description: "Google's enterprise DSP for managing programmatic display, video, and CTV buys." },
    { name: "CM360 (Campaign Manager)", category: "Media", description: "Centralized ad serving, tracking, and attribution across multiple digital channels." },
    { name: "The Trade Desk (TTD)", category: "Media", description: "Leading independent DSP for data-driven programmatic buying across the open internet." },
    { name: "Teads", category: "Media", description: "Specialized outstream video and high-impact display advertising in premium editorial content." },
    { name: "Amazon Advertising", category: "Media", description: "Managing SP, SB, and SD ads within the Amazon ecosystem and via Amazon DSP." },
    { name: "Uber / Instacart Ads", category: "Media", description: "Leveraging first-party delivery data for high-intent retail media placement." },
    { name: "Walmart / Target (RMNs)", category: "Media", description: "(New) Advertising within Retail Media Networks using shopper loyalty data." },
    { name: "Spotify Ads", category: "Media", description: "Digital audio advertising, podcast sponsorships, and video takeovers." },
    { name: "Brave Ads", category: "Media", description: "Privacy-respecting advertising delivered directly to users of the Brave browser." },
    { name: "Connected TV (CTV/OTT)", category: "Media", description: "(New) Buying and measuring ads on streaming services (Hulu, Netflix, Disney+)." },
    { name: "GA4 Media Attribution", category: "Media", description: "Using Google Analytics 4 for cross-channel attribution and data-driven modeling." },
    { name: "Amplitude / Mixpanel", category: "Media", description: "Behavioral tracking to measure how media traffic converts within the product." },
    { name: "Appsflyer / Branch", category: "Media", description: "Deep-linking and mobile app attribution (MMP) for tracking installs and in-app events." },
    { name: "Adobe Analytics", category: "Media", description: "Enterprise-grade web and media analytics for deep-dive customer journey mapping." },
    { name: "MOAT / IAS / DoubleVerify", category: "Media", description: "Measuring viewability, brand safety, and invalid traffic (IVT) across media buys." },
    { name: "Lunio / ClickCease", category: "Media", description: "Protecting ad spend by detecting and blocking bot traffic and click fraud in real-time." },
    { name: "Coindesk / Blockworks", category: "Media", description: "Strategic media placements within leading blockchain and web3 news publications." },
    { name: "The Block / Decrypt", category: "Media", description: "Targeting high-net-worth and tech-savvy audiences in the crypto ecosystem." },
    { name: "Milk Road / TLDR", category: "Media", description: "Sponsoring high-growth, curated newsletters to reach specific professional niches." },
    { name: "WSJ / Financial Times", category: "Media", description: "Direct and programmatic high-impact placements in top-tier financial journalism." },
    { name: "Vox / Premium Editorial", category: "Media", description: "Contextual advertising and custom content partnerships with high-authority publishers." },
    { name: "Marketing Clean Rooms", category: "Media", description: "(New) Analyzing media performance in secure environments (Amazon Marketing Cloud, Snowflake)." },
    { name: "Post-Cookie Tracking", category: "Media", description: "(New) Implementing Privacy Sandbox or ID solutions (UID 2.0) for measurement." }
];

async function seedSkills() {
    console.log(`🌱 Beginning seed of ${skills.length} skills...`);

    // Process in batches of 50 to avoid any size limits or timeouts
    const batchSize = 50;

    for (let i = 0; i < skills.length; i += batchSize) {
        const batch = skills.slice(i, i + batchSize);
        console.log(`Processing batch ${i / batchSize + 1}...`);

        const { error } = await supabase
            .from('skill_catalog')
            .upsert(batch, { onConflict: 'name' });

        if (error) {
            console.error('❌ Error inserting skills:', error);
        }
    }

    console.log('✅ Skill seeding completed.');
}

seedSkills();
