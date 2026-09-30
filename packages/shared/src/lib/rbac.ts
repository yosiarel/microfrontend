export const USER_ROLES = [
  'CUSTOMER',
  'SUPER_ADMIN',
  'OPERATIONS_ADMIN',
  'CONTENT_ADMIN',
] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type SessionRole = UserRole | 'ADMIN';
export type AdminRole = Exclude<UserRole, 'CUSTOMER'>;

export const PERMISSIONS = [
  'dashboard.view',
  'products.manage',
  'orders.manage',
  'blog.manage',
  'testimonials.manage',
  'faq.manage',
  'messages.manage',
  'users.manage',
  'roles.manage',
  'settings.manage',
  'uploads.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const rolePermissions: Record<SessionRole, readonly Permission[]> = {
  CUSTOMER: [],
  SUPER_ADMIN: PERMISSIONS,
  OPERATIONS_ADMIN: ['dashboard.view', 'products.manage', 'orders.manage', 'messages.manage'],
  CONTENT_ADMIN: ['dashboard.view', 'blog.manage', 'testimonials.manage', 'faq.manage', 'messages.manage'],
  ADMIN: PERMISSIONS,
};

export const isAdminRole = (role: unknown): role is Exclude<SessionRole, 'CUSTOMER'> =>
  role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'OPERATIONS_ADMIN' || role === 'CONTENT_ADMIN';

export const hasPermission = (role: unknown, permission: Permission) =>
  isAdminRole(role) && rolePermissions[role].includes(permission);

export const getRoleLabelKey = (role: unknown) => {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return 'superAdmin';
    case 'OPERATIONS_ADMIN':
      return 'operationsAdmin';
    case 'CONTENT_ADMIN':
      return 'contentAdmin';
    default:
      return 'customer';
  }
};
