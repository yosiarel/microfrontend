import type { UserRole } from '@cheerfully/shared/lib/rbac';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatar?: string | null;
  role: UserRole;
  provider: 'LOCAL' | 'GOOGLE';
  createdAt?: string;
  updatedAt?: string;
}
