/** Server-side permission keys. The Super Admin role receives the full set. */
export const PERMISSIONS = {
  PLANETS_CREATE: 'planets.create',
  PLANETS_UPDATE: 'planets.update',
  PLANETS_PUBLISH: 'planets.publish',
  MISSIONS_MANAGE: 'missions.manage',
  SPACECRAFT_MANAGE: 'spacecraft.manage',
  ROADMAP_MANAGE: 'roadmap.manage',
  QUIZZES_MANAGE: 'quizzes.manage',
  MEDIA_UPLOAD: 'media.upload',
  MEDIA_DELETE: 'media.delete',
  DATA_DELETE: 'data.delete',
  CONTENT_MANAGE: 'content.manage',
  SETTINGS_MANAGE: 'settings.manage',
  INTEGRATIONS_MANAGE: 'integrations.manage',
  USERS_MANAGE: 'users.manage',
  ANALYTICS_VIEW: 'analytics.view',
  AUDIT_VIEW: 'audit.view',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  'planets.create': 'Create celestial bodies',
  'planets.update': 'Edit celestial bodies and attach media',
  'planets.publish': 'Publish or archive celestial bodies',
  'missions.manage': 'Create, edit, publish missions and mission updates',
  'spacecraft.manage': 'Create, edit, publish spacecraft records and media',
  'roadmap.manage': 'Manage roadmap items and milestones',
  'quizzes.manage': 'Manage quiz categories, quizzes, questions and options',
  'media.upload': 'Upload and manage media assets',
  'media.delete': 'Permanently delete unused media from the database and storage',
  'data.delete': 'Permanently delete any content record (and media only it uses) from the database and storage',
  'content.manage': 'Manage CMS pages, navigation and articles',
  'settings.manage': 'Change site settings',
  'integrations.manage': 'Configure Cloudflare R2 storage, media migration and backups',
  'users.manage': 'Manage users, roles and permissions',
  'analytics.view': 'View dashboard and analytics',
  'audit.view': 'View audit logs',
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS) as PermissionKey[];
export const SUPER_ADMIN_ROLE = 'super_admin';
