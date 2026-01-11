import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js@2";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Supabase client for server operations
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

// Middleware to check authentication
async function requireAuth(c: any, next: any) {
  // For MVP: Skip auth check, use mock user ID
  c.set('userId', 'mock-admin-123');
  c.set('userEmail', 'yoann.leny@monks.com');
  await next();
  
  /* Production auth code (commented out for MVP):
  const accessToken = c.req.header('Authorization')?.split(' ')[1];
  
  if (!accessToken) {
    return c.json({ error: 'Authorization required: Missing access token in request header' }, 401);
  }

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  
  if (error || !user?.id) {
    console.log('Authorization error while validating user access token:', error);
    return c.json({ error: 'Authorization error: Invalid or expired access token' }, 401);
  }

  // Store user info in context for use in route handlers
  c.set('userId', user.id);
  c.set('userEmail', user.email);
  await next();
  */
}

// ============================================================================
// AUTH ROUTES
// ============================================================================

// Sign up - Creates a new user account
app.post("/make-server-d501b595/auth/signup", async (c) => {
  try {
    const { email, password, name, role = 'team_member' } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }

    // Create user with Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.log('Sign up error while creating user account:', error);
      return c.json({ error: error.message }, 400);
    }

    // Create user profile in KV store
    const userProfile = {
      id: data.user.id,
      email,
      name,
      role,
      title: '',
      team: '',
      department: '',
      employeeId: '',
      linkedinUrl: '',
      githubUrl: '',
      languages: [],
      timezone: '',
      notificationFrequency: 'weekly',
      publicProfile: true,
      allowEndorsements: true,
      profileCompleteness: 20, // Initial completeness
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await kv.set(`user:${data.user.id}`, userProfile);

    return c.json({ 
      user: data.user,
      profile: userProfile 
    }, 201);
  } catch (error) {
    console.log('Unexpected error during sign up:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Create profile for OAuth users (Google, etc.)
app.post("/make-server-d501b595/auth/create-oauth-profile", async (c) => {
  try {
    const { userId, email, name, role = 'team_member' } = await c.req.json();

    if (!userId || !email || !name) {
      return c.json({ error: 'userId, email, and name are required' }, 400);
    }

    // Check if profile already exists
    const existingProfile = await kv.get(`user:${userId}`);
    if (existingProfile) {
      return c.json(existingProfile);
    }

    // Create user profile in KV store
    const userProfile = {
      id: userId,
      email,
      name,
      role,
      title: '',
      team: '',
      department: '',
      employeeId: '',
      linkedinUrl: '',
      githubUrl: '',
      languages: [],
      timezone: '',
      notificationFrequency: 'weekly',
      publicProfile: true,
      allowEndorsements: true,
      profileCompleteness: 20, // Initial completeness
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await kv.set(`user:${userId}`, userProfile);

    return c.json(userProfile, 201);
  } catch (error) {
    console.log('Unexpected error during OAuth profile creation:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// USER PROFILE ROUTES
// ============================================================================

// Get current user profile
app.get("/make-server-d501b595/profile", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const profile = await kv.get(`user:${userId}`);

    if (!profile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    return c.json(profile);
  } catch (error) {
    console.log('Error fetching user profile:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Update user profile
app.put("/make-server-d501b595/profile", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const updates = await c.req.json();

    const currentProfile = await kv.get(`user:${userId}`);
    if (!currentProfile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    // Calculate profile completeness
    const updatedProfile = { ...currentProfile, ...updates, updatedAt: new Date().toISOString() };
    updatedProfile.profileCompleteness = calculateProfileCompleteness(updatedProfile);

    await kv.set(`user:${userId}`, updatedProfile);

    return c.json(updatedProfile);
  } catch (error) {
    console.log('Error updating user profile:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get all users (for managers/admins)
app.get("/make-server-d501b595/users", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const currentUser = await kv.get(`user:${userId}`);

    if (!currentUser || !['manager', 'admin', 'skill_category_owner'].includes(currentUser.role)) {
      return c.json({ error: 'Insufficient permissions' }, 403);
    }

    const users = await kv.getByPrefix('user:');
    
    // Filter based on role
    let filteredUsers = users;
    if (currentUser.role === 'manager') {
      // Managers can only see their team
      filteredUsers = users.filter((u: any) => u.team === currentUser.team);
    }

    return c.json(filteredUsers);
  } catch (error) {
    console.log('Error fetching users:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// SKILLS ROUTES
// ============================================================================

// Get all skills catalog
app.get("/make-server-d501b595/skills/catalog", requireAuth, async (c) => {
  try {
    const skills = await kv.getByPrefix('skill_def:');
    return c.json(skills);
  } catch (error) {
    console.log('Error fetching skills catalog:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Create new skill definition (admin only)
app.post("/make-server-d501b595/skills/catalog", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const currentUser = await kv.get(`user:${userId}`);

    if (!currentUser || !['admin', 'skill_category_owner'].includes(currentUser.role)) {
      return c.json({ error: 'Insufficient permissions' }, 403);
    }

    const skillData = await c.req.json();
    const skillId = `skill_def:${Date.now()}_${skillData.name.toLowerCase().replace(/\s+/g, '_')}`;

    const skillDefinition = {
      id: skillId,
      name: skillData.name,
      category: skillData.category,
      description: skillData.description || '',
      proficiencyGuidelines: skillData.proficiencyGuidelines || {},
      relatedSkills: skillData.relatedSkills || [],
      marketDemand: skillData.marketDemand || 'medium',
      certificationLinks: skillData.certificationLinks || [],
      learningResources: skillData.learningResources || [],
      isDeprecated: false,
      createdAt: new Date().toISOString(),
      createdBy: userId
    };

    await kv.set(skillId, skillDefinition);

    return c.json(skillDefinition, 201);
  } catch (error) {
    console.log('Error creating skill definition:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get user's skills
app.get("/make-server-d501b595/skills/user/:userId", requireAuth, async (c) => {
  try {
    const targetUserId = c.param('userId');
    const skills = await kv.getByPrefix(`user_skill:${targetUserId}:`);
    // Return empty array if no skills found (not an error)
    return c.json(skills || []);
  } catch (error) {
    console.log('Error fetching user skills:', error);
    // Return empty array on error for MVP (graceful degradation)
    return c.json([]);
  }
});

// Update user skills
app.put("/make-server-d501b595/skills/user", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const { skillId, proficiency, wantToLearn, certified, confidence } = await c.req.json();

    const userSkillKey = `user_skill:${userId}:${skillId}`;
    const userSkill = {
      userId,
      skillId,
      proficiency: proficiency || 0,
      wantToLearn: wantToLearn || false,
      certified: certified || false,
      confidence: confidence || 'medium',
      endorsements: [],
      lastUpdated: new Date().toISOString()
    };

    await kv.set(userSkillKey, userSkill);

    return c.json(userSkill);
  } catch (error) {
    console.log('Error updating user skill:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Bulk update user skills
app.post("/make-server-d501b595/skills/user/bulk", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const { skills } = await c.req.json();

    const keys = [];
    const values = [];
    
    for (const skill of skills) {
      const userSkillKey = `user_skill:${userId}:${skill.skillId}`;
      keys.push(userSkillKey);
      values.push({
        userId,
        skillId: skill.skillId,
        proficiency: skill.proficiency || 0,
        wantToLearn: skill.wantToLearn || false,
        certified: skill.certified || false,
        confidence: skill.confidence || 'medium',
        endorsements: skill.endorsements || [],
        lastUpdated: new Date().toISOString()
      });
    }

    await kv.mset(keys, values);

    return c.json({ success: true, count: keys.length });
  } catch (error) {
    console.log('Error bulk updating user skills:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// CERTIFICATIONS ROUTES
// ============================================================================

// Get user certifications
app.get("/make-server-d501b595/certifications/user/:userId", requireAuth, async (c) => {
  try {
    const targetUserId = c.param('userId');
    const certifications = await kv.getByPrefix(`cert:${targetUserId}:`);
    // Return empty array if no certifications found (not an error)
    return c.json(certifications || []);
  } catch (error) {
    console.log('Error fetching certifications:', error);
    // Return empty array on error for MVP (graceful degradation)
    return c.json([]);
  }
});

// Add certification
app.post("/make-server-d501b595/certifications", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const certData = await c.req.json();

    const certId = `cert:${userId}:${Date.now()}`;
    const certification = {
      id: certId,
      userId,
      skillId: certData.skillId || null,
      name: certData.name,
      issuer: certData.issuer,
      issueDate: certData.issueDate,
      expirationDate: certData.expirationDate,
      credentialId: certData.credentialId || '',
      verificationUrl: certData.verificationUrl || '',
      fileUrl: certData.fileUrl || '',
      status: certData.expirationDate ? (new Date(certData.expirationDate) < new Date() ? 'expired' : 'valid') : 'valid',
      reminderSettings: certData.reminderSettings || { '90days': true, '30days': true, '7days': true },
      verified: false,
      createdAt: new Date().toISOString()
    };

    await kv.set(certId, certification);

    return c.json(certification, 201);
  } catch (error) {
    console.log('Error adding certification:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Update certification
app.put("/make-server-d501b595/certifications/:certId", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const certId = c.param('certId');
    const updates = await c.req.json();

    const existingCert = await kv.get(certId);
    if (!existingCert) {
      return c.json({ error: 'Certification not found' }, 404);
    }

    if (existingCert.userId !== userId) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const updatedCert = {
      ...existingCert,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await kv.set(certId, updatedCert);

    return c.json(updatedCert);
  } catch (error) {
    console.log('Error updating certification:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Delete certification
app.delete("/make-server-d501b595/certifications/:certId", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const certId = c.param('certId');

    const existingCert = await kv.get(certId);
    if (!existingCert) {
      return c.json({ error: 'Certification not found' }, 404);
    }

    if (existingCert.userId !== userId) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    await kv.del(certId);

    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting certification:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Upload certification file
app.post("/make-server-d501b595/upload/certification", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    const certName = formData.get('certName') as string;

    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    // Create bucket if it doesn't exist
    const bucketName = 'make-d501b595-certifications';
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      await supabase.storage.createBucket(bucketName, {
        public: false,
        fileSizeLimit: 10485760 // 10MB
      });
    }

    // Upload file with unique name
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}_${certName.replace(/[^a-zA-Z0-9]/g, '_')}.${fileExt}`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false
      });

    if (uploadError) {
      console.log('Error uploading file to storage:', uploadError);
      return c.json({ error: 'Failed to upload file' }, 500);
    }

    // Create signed URL (valid for 1 year)
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 31536000); // 1 year in seconds

    if (signedUrlError) {
      console.log('Error creating signed URL:', signedUrlError);
      return c.json({ error: 'Failed to create file URL' }, 500);
    }

    return c.json({
      fileUrl: signedUrlData.signedUrl,
      fileName: file.name,
      filePath: fileName
    });
  } catch (error) {
    console.log('Error in certification file upload:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// ENDORSEMENTS ROUTES
// ============================================================================

// Search for people by skills
app.post("/make-server-d501b595/people/search", requireAuth, async (c) => {
  try {
    const { filters } = await c.req.json();
    
    if (!filters || filters.length === 0) {
      return c.json({ users: [] });
    }

    // Get all users
    const allUsers = await kv.getByPrefix('user:');
    const matchingUsers = [];

    // For each user, check if they match ALL skill filters
    for (const user of allUsers) {
      let totalMatches = 0;
      let totalFilters = filters.length;

      for (const filter of filters) {
        const userSkill = await kv.get(`user_skill:${user.id}:${filter.skillId}`);
        
        if (!userSkill) continue;

        let matches = true;

        // Check proficiency - now supports arrays
        if (filter.proficiency !== undefined && Array.isArray(filter.proficiency) && filter.proficiency.length > 0) {
          // Check if user's proficiency matches any of the selected levels
          const userProficiency = userSkill.proficiency || 0;
          matches = matches && filter.proficiency.includes(userProficiency);
        }

        // Check want to learn
        if (filter.wantToLearn !== undefined && filter.wantToLearn) {
          matches = matches && userSkill.wantToLearn === true;
        }

        // Check certified
        if (filter.certified !== undefined && filter.certified) {
          matches = matches && userSkill.certified === true;
        }

        if (matches) {
          totalMatches++;
        }
      }

      // Only include users who match at least one filter
      if (totalMatches > 0) {
        const matchScore = Math.round((totalMatches / totalFilters) * 100);
        matchingUsers.push({
          id: user.id,
          name: user.name,
          email: user.email,
          title: user.title,
          team: user.team,
          department: user.department,
          region: user.region || 'NAMER', // Default to NAMER if not set
          matchScore
        });
      }
    }

    // Sort by match score (highest first)
    matchingUsers.sort((a, b) => b.matchScore - a.matchScore);

    return c.json({ users: matchingUsers });
  } catch (error) {
    console.log('Error searching for people:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Request endorsement
app.post("/make-server-d501b595/endorsements/request", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const { skillId, endorserUserId, message } = await c.req.json();

    const endorsementId = `endorsement:${Date.now()}`;
    const endorsement = {
      id: endorsementId,
      userId,
      skillId,
      endorserUserId,
      message: message || '',
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    await kv.set(endorsementId, endorsement);

    return c.json(endorsement, 201);
  } catch (error) {
    console.log('Error requesting endorsement:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Approve/reject endorsement
app.put("/make-server-d501b595/endorsements/:endorsementId", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const endorsementId = c.param('endorsementId');
    const { status, rating } = await c.req.json();

    const endorsement = await kv.get(endorsementId);
    if (!endorsement) {
      return c.json({ error: 'Endorsement not found' }, 404);
    }

    if (endorsement.endorserUserId !== userId) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const updatedEndorsement = {
      ...endorsement,
      status,
      rating: rating || null,
      respondedAt: new Date().toISOString()
    };

    await kv.set(endorsementId, updatedEndorsement);

    // If approved, update the user's skill with endorsement
    if (status === 'approved') {
      const userSkillKey = `user_skill:${endorsement.userId}:${endorsement.skillId}`;
      const userSkill = await kv.get(userSkillKey);
      if (userSkill) {
        userSkill.endorsements = userSkill.endorsements || [];
        userSkill.endorsements.push({
          endorserId: userId,
          date: new Date().toISOString(),
          rating
        });
        await kv.set(userSkillKey, userSkill);
      }
    }

    return c.json(updatedEndorsement);
  } catch (error) {
    console.log('Error updating endorsement:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// ANALYTICS & REPORTING ROUTES
// ============================================================================

// Get team analytics (for managers)
app.get("/make-server-d501b595/analytics/team", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const currentUser = await kv.get(`user:${userId}`);

    if (!currentUser || !['manager', 'admin'].includes(currentUser.role)) {
      return c.json({ error: 'Insufficient permissions' }, 403);
    }

    // Get team members
    const allUsers = await kv.getByPrefix('user:');
    const teamMembers = currentUser.role === 'admin' 
      ? allUsers 
      : allUsers.filter((u: any) => u.team === currentUser.team);

    // Get all skills for team
    const teamSkills = [];
    for (const member of teamMembers) {
      const skills = await kv.getByPrefix(`user_skill:${member.id}:`);
      teamSkills.push(...skills);
    }

    // Calculate analytics
    const skillDistribution: any = {};
    const proficiencyStats: any = {};
    const wantToLearnSkills: any = {};

    teamSkills.forEach((skill: any) => {
      skillDistribution[skill.skillId] = (skillDistribution[skill.skillId] || 0) + 1;
      
      if (skill.wantToLearn) {
        wantToLearnSkills[skill.skillId] = (wantToLearnSkills[skill.skillId] || 0) + 1;
      }

      if (skill.proficiency > 0) {
        if (!proficiencyStats[skill.skillId]) {
          proficiencyStats[skill.skillId] = { total: 0, count: 0 };
        }
        proficiencyStats[skill.skillId].total += skill.proficiency;
        proficiencyStats[skill.skillId].count += 1;
      }
    });

    return c.json({
      teamSize: teamMembers.length,
      totalSkills: Object.keys(skillDistribution).length,
      skillDistribution,
      proficiencyStats,
      wantToLearnSkills,
      profileCompleteness: {
        average: teamMembers.reduce((sum: number, m: any) => sum + (m.profileCompleteness || 0), 0) / teamMembers.length,
        distribution: teamMembers.map((m: any) => ({ userId: m.id, name: m.name, completeness: m.profileCompleteness }))
      }
    });
  } catch (error) {
    console.log('Error fetching team analytics:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get skill gap analysis
app.get("/make-server-d501b595/analytics/skill-gaps", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const currentUser = await kv.get(`user:${userId}`);

    if (!currentUser || !['manager', 'admin'].includes(currentUser.role)) {
      return c.json({ error: 'Insufficient permissions' }, 403);
    }

    // Get all skill definitions
    const skillDefs = await kv.getByPrefix('skill_def:');
    const allUsers = await kv.getByPrefix('user:');
    const teamMembers = currentUser.role === 'admin' 
      ? allUsers 
      : allUsers.filter((u: any) => u.team === currentUser.team);

    const gaps = [];

    for (const skillDef of skillDefs) {
      let hasSkill = 0;
      let averageProficiency = 0;
      let wantsToLearn = 0;

      for (const member of teamMembers) {
        const userSkill = await kv.get(`user_skill:${member.id}:${skillDef.id}`);
        if (userSkill) {
          if (userSkill.proficiency > 0) {
            hasSkill++;
            averageProficiency += userSkill.proficiency;
          }
          if (userSkill.wantToLearn) {
            wantsToLearn++;
          }
        }
      }

      const coverage = (hasSkill / teamMembers.length) * 100;
      
      if (coverage < 50) { // Less than 50% coverage indicates a gap
        gaps.push({
          skillId: skillDef.id,
          skillName: skillDef.name,
          category: skillDef.category,
          coverage,
          averageProficiency: hasSkill > 0 ? averageProficiency / hasSkill : 0,
          wantsToLearn,
          recommendation: coverage < 25 ? 'critical' : 'important'
        });
      }
    }

    return c.json(gaps.sort((a, b) => a.coverage - b.coverage));
  } catch (error) {
    console.log('Error fetching skill gaps:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// NOTIFICATION ROUTES (for reminders)
// ============================================================================

// Get pending notifications for user
app.get("/make-server-d501b595/notifications", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const notifications = await kv.getByPrefix(`notification:${userId}:`);
    return c.json(notifications);
  } catch (error) {
    console.log('Error fetching notifications:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Mark notification as read
app.put("/make-server-d501b595/notifications/:notificationId/read", requireAuth, async (c) => {
  try {
    const notificationId = c.param('notificationId');
    const notification = await kv.get(notificationId);
    
    if (notification) {
      notification.read = true;
      notification.readAt = new Date().toISOString();
      await kv.set(notificationId, notification);
    }

    return c.json({ success: true });
  } catch (error) {
    console.log('Error marking notification as read:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function calculateProfileCompleteness(profile: any): number {
  const fields = [
    'name', 'email', 'title', 'team', 'department', 'employeeId',
    'linkedinUrl', 'githubUrl', 'languages', 'timezone'
  ];

  const weights = {
    core: 0.4, // name, email, title, team
    skills: 0.4, // handled separately
    certifications: 0.1,
    optional: 0.1
  };

  let coreScore = 0;
  const coreFields = ['name', 'email', 'title', 'team'];
  coreFields.forEach(field => {
    if (profile[field]) coreScore += 1;
  });
  coreScore = (coreScore / coreFields.length) * 100 * weights.core;

  let optionalScore = 0;
  const optionalFields = ['department', 'employeeId', 'linkedinUrl', 'githubUrl', 'languages', 'timezone'];
  optionalFields.forEach(field => {
    if (profile[field] && (Array.isArray(profile[field]) ? profile[field].length > 0 : true)) {
      optionalScore += 1;
    }
  });
  optionalScore = (optionalScore / optionalFields.length) * 100 * weights.optional;

  // Skills and certifications would be added dynamically
  return Math.round(coreScore + optionalScore);
}

// Health check endpoint
app.get("/make-server-d501b595/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Initialize MVP mock user profile
app.post("/make-server-d501b595/init/mock-profile", async (c) => {
  try {
    const mockUserId = 'mock-admin-123';
    
    // Check if already exists
    const existing = await kv.get(`user:${mockUserId}`);
    if (existing) {
      return c.json({ exists: true, profile: existing });
    }

    // Create mock admin profile
    const mockProfile = {
      id: mockUserId,
      email: 'yoann.leny@monks.com',
      name: 'Yoann Leny',
      role: 'admin',
      title: 'Platform Administrator',
      team: 'Engineering',
      department: 'Technology',
      employeeId: 'MOCK001',
      linkedinUrl: '',
      githubUrl: '',
      languages: ['English', 'French'],
      timezone: 'Europe/Paris',
      notificationFrequency: 'weekly',
      publicProfile: true,
      allowEndorsements: true,
      profileCompleteness: 85,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await kv.set(`user:${mockUserId}`, mockProfile);

    return c.json({ created: true, profile: mockProfile }, 201);
  } catch (error) {
    console.log('Error initializing mock profile:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Initialize default skills (for first-time setup)
app.post("/make-server-d501b595/init/skills", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const currentUser = await kv.get(`user:${userId}`);

    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }

    // Check if skills already exist
    const existingSkills = await kv.getByPrefix('skill_def:');
    if (existingSkills && existingSkills.length > 0) {
      return c.json({ message: 'Skills already initialized', count: existingSkills.length });
    }

    // Default skills to create
    const defaultSkills = [
      // Programming Languages
      { name: 'JavaScript', category: 'Programming Languages', description: 'Modern JavaScript (ES6+) for web development', marketDemand: 'high' },
      { name: 'TypeScript', category: 'Programming Languages', description: 'Typed superset of JavaScript', marketDemand: 'high' },
      { name: 'Python', category: 'Programming Languages', description: 'General-purpose programming language', marketDemand: 'high' },
      { name: 'Java', category: 'Programming Languages', description: 'Enterprise application development', marketDemand: 'high' },
      { name: 'C#', category: 'Programming Languages', description: '.NET development language', marketDemand: 'medium' },
      { name: 'Go', category: 'Programming Languages', description: 'Modern systems programming language', marketDemand: 'medium' },
      { name: 'Rust', category: 'Programming Languages', description: 'Systems programming with memory safety', marketDemand: 'medium' },
      { name: 'PHP', category: 'Programming Languages', description: 'Web development language', marketDemand: 'medium' },
      
      // Frontend Frameworks
      { name: 'React', category: 'Frontend Frameworks', description: 'Component-based UI library', marketDemand: 'high' },
      { name: 'Vue.js', category: 'Frontend Frameworks', description: 'Progressive JavaScript framework', marketDemand: 'high' },
      { name: 'Angular', category: 'Frontend Frameworks', description: 'TypeScript-based web framework', marketDemand: 'medium' },
      { name: 'Svelte', category: 'Frontend Frameworks', description: 'Compiler-based JavaScript framework', marketDemand: 'low' },
      
      // Backend Frameworks
      { name: 'Node.js', category: 'Backend Frameworks', description: 'JavaScript runtime for server-side development', marketDemand: 'high' },
      { name: 'Express.js', category: 'Backend Frameworks', description: 'Minimal Node.js web framework', marketDemand: 'high' },
      { name: 'Django', category: 'Backend Frameworks', description: 'Python web framework', marketDemand: 'high' },
      { name: 'Flask', category: 'Backend Frameworks', description: 'Lightweight Python web framework', marketDemand: 'medium' },
      { name: 'Spring Boot', category: 'Backend Frameworks', description: 'Java enterprise framework', marketDemand: 'high' },
      { name: 'Ruby on Rails', category: 'Backend Frameworks', description: 'Full-stack web framework', marketDemand: 'medium' },
      
      // Databases
      { name: 'PostgreSQL', category: 'Databases', description: 'Advanced open-source relational database', marketDemand: 'high' },
      { name: 'MySQL', category: 'Databases', description: 'Popular open-source relational database', marketDemand: 'high' },
      { name: 'MongoDB', category: 'Databases', description: 'NoSQL document database', marketDemand: 'high' },
      { name: 'Redis', category: 'Databases', description: 'In-memory data structure store', marketDemand: 'high' },
      { name: 'Elasticsearch', category: 'Databases', description: 'Search and analytics engine', marketDemand: 'medium' },
      
      // Cloud & DevOps
      { name: 'AWS', category: 'Cloud & DevOps', description: 'Amazon Web Services cloud platform', marketDemand: 'high' },
      { name: 'Azure', category: 'Cloud & DevOps', description: 'Microsoft cloud platform', marketDemand: 'high' },
      { name: 'Google Cloud', category: 'Cloud & DevOps', description: 'Google Cloud Platform (GCP)', marketDemand: 'high' },
      { name: 'Docker', category: 'Cloud & DevOps', description: 'Container platform', marketDemand: 'high' },
      { name: 'Kubernetes', category: 'Cloud & DevOps', description: 'Container orchestration', marketDemand: 'high' },
      { name: 'CI/CD', category: 'Cloud & DevOps', description: 'Continuous Integration/Deployment', marketDemand: 'high' },
      { name: 'Terraform', category: 'Cloud & DevOps', description: 'Infrastructure as Code', marketDemand: 'medium' },
      
      // Design & UX
      { name: 'Figma', category: 'Design & UX', description: 'UI/UX design tool', marketDemand: 'high' },
      { name: 'Adobe XD', category: 'Design & UX', description: 'UI/UX design and prototyping', marketDemand: 'medium' },
      { name: 'Sketch', category: 'Design & UX', description: 'Digital design toolkit', marketDemand: 'medium' },
      { name: 'UI/UX Design', category: 'Design & UX', description: 'User interface and experience design principles', marketDemand: 'high' },
      
      // Data & Analytics
      { name: 'SQL', category: 'Data & Analytics', description: 'Structured Query Language', marketDemand: 'high' },
      { name: 'Data Analysis', category: 'Data & Analytics', description: 'Data analysis and interpretation', marketDemand: 'high' },
      { name: 'Machine Learning', category: 'Data & Analytics', description: 'ML algorithms and applications', marketDemand: 'high' },
      { name: 'Power BI', category: 'Data & Analytics', description: 'Business intelligence tool', marketDemand: 'medium' },
      
      // Project Management
      { name: 'Agile/Scrum', category: 'Project Management', description: 'Agile methodologies', marketDemand: 'high' },
      { name: 'Jira', category: 'Project Management', description: 'Project tracking tool', marketDemand: 'high' },
      { name: 'Project Leadership', category: 'Project Management', description: 'Leading and managing projects', marketDemand: 'high' }
    ];

    // Create all skills
    const createdSkills = [];
    for (const skillData of defaultSkills) {
      const skillId = `skill_def:${Date.now()}_${Math.random().toString(36).substr(2, 9)}_${skillData.name.toLowerCase().replace(/\s+/g, '_')}`;
      const skill = {
        id: skillId,
        name: skillData.name,
        category: skillData.category,
        description: skillData.description,
        proficiencyGuidelines: {
          1: 'Beginner - Basic understanding',
          2: 'Intermediate - Can work with guidance',
          3: 'Proficient - Independent work capability',
          4: 'Advanced - Can mentor others',
          5: 'Expert - Recognized authority'
        },
        relatedSkills: [],
        marketDemand: skillData.marketDemand || 'medium',
        certificationLinks: [],
        learningResources: [],
        isDeprecated: false,
        createdAt: new Date().toISOString(),
        createdBy: userId
      };
      
      await kv.set(skillId, skill);
      createdSkills.push(skill);
      
      // Small delay to ensure unique timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    return c.json({ success: true, count: createdSkills.length, skills: createdSkills }, 201);
  } catch (error) {
    console.log('Error initializing default skills:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

Deno.serve(app.fetch);