import { db } from './db';
import { 
  roles, 
  permissions, 
  rolePermissions, 
  users, 
  userRoles 
} from '../shared/schema';
import { eq } from 'drizzle-orm';

async function seed() {
  console.log('🌱 Starting database seed...');

  try {
    // Clear existing data (in reverse order of dependencies)
    await db.delete(rolePermissions);
    await db.delete(userRoles);
    await db.delete(permissions);
    await db.delete(roles);

    // Create roles based on the permission diagram
    const [implementationSpecialistRole] = await db.insert(roles).values({
      name: 'Implementation Specialist',
      description: 'View-specific access with full ownership of assigned areas and read-only access to other areas',
      isSystemRole: true,
      isActive: true,
    }).returning();

    const [engagementManagerRole] = await db.insert(roles).values({
      name: 'Engagement Manager',
      description: 'Global access with no specific area assignment - full access to all areas and management functions',
      isSystemRole: true,
      isActive: true,
    }).returning();

    const [mpdRole] = await db.insert(roles).values({
      name: 'MPD',
      description: 'Master Process Developer - Limited access role',
      isSystemRole: true,
      isActive: true,
    }).returning();

    console.log('✅ Roles created');

    // Create permissions based on the diagram
    const permissionsData = [
      // === ASSIGNED AREA PERMISSIONS (For Implementation Specialists) ===
      { name: 'area.assigned.view', resource: 'area_assigned', action: 'read', 
        description: 'View/Access assigned areas', category: 'Assigned Area - Full Ownership' },
      { name: 'area.assigned.create', resource: 'area_assigned', action: 'create', 
        description: 'Create content in assigned areas', category: 'Assigned Area - Full Ownership' },
      { name: 'area.assigned.modify', resource: 'area_assigned', action: 'update', 
        description: 'Modify content in assigned areas', category: 'Assigned Area - Full Ownership' },
      { name: 'area.assigned.delete', resource: 'area_assigned', action: 'delete', 
        description: 'Delete content in assigned areas', category: 'Assigned Area - Full Ownership' },
      
      // Findings permissions for assigned areas
      { name: 'findings.assigned.create', resource: 'findings_assigned', action: 'create', 
        description: 'Create findings in assigned areas', category: 'Assigned Area - Full Ownership' },
      { name: 'findings.assigned.modify', resource: 'findings_assigned', action: 'update', 
        description: 'Modify findings in assigned areas', category: 'Assigned Area - Full Ownership' },
      { name: 'findings.assigned.delete', resource: 'findings_assigned', action: 'delete', 
        description: 'Delete findings in assigned areas', category: 'Assigned Area - Full Ownership' },
      
      // Operational studies for assigned areas
      { name: 'studies.assigned.crud', resource: 'studies_assigned', action: 'manage', 
        description: 'Full CRUD for operational studies in assigned areas', category: 'Assigned Area - Full Ownership' },
      
      // === OTHER AREAS PERMISSIONS (Read Only for Implementation Specialists) ===
      { name: 'area.others.view', resource: 'area_others', action: 'read', 
        description: 'View reports from other areas', category: 'Other Areas - Read Only' },
      { name: 'insights.others.view', resource: 'insights_others', action: 'read', 
        description: 'View shared insights from other areas', category: 'Other Areas - Read Only' },
      { name: 'studies.others.view', resource: 'studies_others', action: 'read', 
        description: 'View operational studies from other areas', category: 'Other Areas - Read Only' },
      
      // === ALL AREAS PERMISSIONS (For Engagement Manager) ===
      { name: 'area.all.view', resource: 'area_all', action: 'read', 
        description: 'View all areas', category: 'All Areas - Full Access' },
      { name: 'area.all.create', resource: 'area_all', action: 'create', 
        description: 'Create content in all areas', category: 'All Areas - Full Access' },
      { name: 'area.all.modify', resource: 'area_all', action: 'update', 
        description: 'Modify content in all areas', category: 'All Areas - Full Access' },
      { name: 'area.all.delete', resource: 'area_all', action: 'delete', 
        description: 'Delete content in all areas', category: 'All Areas - Full Access' },
      
      // Findings control for all areas
      { name: 'findings.all.manage', resource: 'findings_all', action: 'manage', 
        description: 'Full control over findings in all areas', category: 'All Areas - Full Access' },
      
      // Assignments management
      { name: 'assignments.manage', resource: 'assignments', action: 'manage', 
        description: 'Manage area assignments for team members', category: 'All Areas - Full Access' },
      
      // Admin controls
      { name: 'admin.controls', resource: 'admin', action: 'manage', 
        description: 'Access to admin controls', category: 'All Areas - Full Access' },
      
      // === MANAGEMENT FUNCTIONS (For Engagement Manager) ===
      { name: 'users.manage', resource: 'users', action: 'manage', 
        description: 'User management capabilities', category: 'Management Functions' },
      { name: 'quality.review', resource: 'quality_control', action: 'manage', 
        description: 'Perform quality control reviews', category: 'Management Functions' },
      { name: 'reports.executive', resource: 'executive_reports', action: 'manage', 
        description: 'Create and manage executive reports', category: 'Management Functions' },
      { name: 'reports.approve', resource: 'reports', action: 'approve', 
        description: 'Approve reports and findings', category: 'Management Functions' },
      
      // === CORE PERMISSIONS (Common) ===
      { name: 'engagements.view', resource: 'engagements', action: 'read', 
        description: 'View engagements', category: 'Core' },
      { name: 'engagements.create', resource: 'engagements', action: 'create', 
        description: 'Create engagements', category: 'Core' },
      { name: 'engagements.update', resource: 'engagements', action: 'update', 
        description: 'Update engagements', category: 'Core' },
      { name: 'engagements.delete', resource: 'engagements', action: 'delete', 
        description: 'Delete engagements', category: 'Core' },
      
      { name: 'schedules.view', resource: 'schedules', action: 'read', 
        description: 'View master schedules', category: 'Core' },
      { name: 'schedules.manage', resource: 'schedules', action: 'manage', 
        description: 'Manage master schedules', category: 'Core' },
      
      { name: 'contacts.view', resource: 'contacts', action: 'read', 
        description: 'View client contacts', category: 'Core' },
      { name: 'contacts.manage', resource: 'contacts', action: 'manage', 
        description: 'Manage client contacts', category: 'Core' },
    ];

    const insertedPermissions = await db.insert(permissions).values(permissionsData).returning();
    console.log(`✅ ${insertedPermissions.length} permissions created`);

    // Assign permissions to Implementation Specialist role
    const implementationSpecialistPermissions = [
      'area.assigned.view',
      'area.assigned.create',
      'area.assigned.modify',
      'area.assigned.delete',
      'findings.assigned.create',
      'findings.assigned.modify',
      'findings.assigned.delete',
      'studies.assigned.crud',
      'area.others.view',
      'insights.others.view',
      'studies.others.view',
      'engagements.view',
      'schedules.view',
      'contacts.view',
    ];

    for (const permName of implementationSpecialistPermissions) {
      const perm = insertedPermissions.find(p => p.name === permName);
      if (perm) {
        await db.insert(rolePermissions).values({
          roleId: implementationSpecialistRole.id,
          permissionId: perm.id,
        });
      }
    }
    console.log('✅ Implementation Specialist permissions assigned');

    // Assign permissions to Engagement Manager role - they get everything except system settings
    const engagementManagerPermissions = [
      'area.all.view',
      'area.all.create',
      'area.all.modify',
      'area.all.delete',
      'findings.all.manage',
      'assignments.manage',
      'admin.controls',
      'users.manage',
      'quality.review',
      'reports.executive',
      'reports.approve',
      'engagements.view',
      'engagements.create',
      'engagements.update',
      'engagements.delete',
      'schedules.view',
      'schedules.manage',
      'contacts.view',
      'contacts.manage',
    ];

    for (const permName of engagementManagerPermissions) {
      const perm = insertedPermissions.find(p => p.name === permName);
      if (perm) {
        await db.insert(rolePermissions).values({
          roleId: engagementManagerRole.id,
          permissionId: perm.id,
        });
      }
    }
    console.log('✅ Engagement Manager permissions assigned');

    // Create sample users with roles
    const [adminUser] = await db.insert(users).values({
      username: 'admin',
      password: 'admin123', // Note: This should be hashed in production
      fullName: 'System Administrator',
      email: 'admin@brooksintl.com',
      isActive: true,
      isSuperAdmin: true,
    }).returning();

    const [emUser] = await db.insert(users).values({
      username: 'engagement.manager',
      password: 'manager123', // Note: This should be hashed in production
      fullName: 'John Smith (Engagement Manager)',
      email: 'john.smith@brooksintl.com',
      isActive: true,
      isSuperAdmin: false,
    }).returning();

    const [isUser1] = await db.insert(users).values({
      username: 'impl.specialist1',
      password: 'specialist123', // Note: This should be hashed in production
      fullName: 'Sarah Johnson (Implementation Specialist)',
      email: 'sarah.johnson@brooksintl.com',
      isActive: true,
      isSuperAdmin: false,
    }).returning();

    const [isUser2] = await db.insert(users).values({
      username: 'impl.specialist2',
      password: 'specialist123', // Note: This should be hashed in production
      fullName: 'Mike Chen (Implementation Specialist)',
      email: 'mike.chen@brooksintl.com',
      isActive: true,
      isSuperAdmin: false,
    }).returning();

    console.log('✅ Sample users created');

    // Assign roles to users
    await db.insert(userRoles).values([
      {
        userId: emUser.id,
        roleId: engagementManagerRole.id,
      },
      {
        userId: isUser1.id,
        roleId: implementationSpecialistRole.id,
      },
      {
        userId: isUser2.id,
        roleId: implementationSpecialistRole.id,
      },
    ]);

    console.log('✅ User roles assigned');
    console.log('\n🎉 Database seed completed successfully!');
    console.log('\nCreated users:');
    console.log('  - admin / admin123 (Super Admin)');
    console.log('  - engagement.manager / manager123 (Engagement Manager)');
    console.log('  - impl.specialist1 / specialist123 (Implementation Specialist)');
    console.log('  - impl.specialist2 / specialist123 (Implementation Specialist)');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

// Run the seed function
seed().catch((err) => {
  console.error('Failed to seed database:', err);
  process.exit(1);
});