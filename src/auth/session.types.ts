import type { PermissionKey } from './permissions';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  displayName: string;
  mfaEnabled: boolean;
  roles: string[];
  permissions: PermissionKey[];
}

export interface AuthenticatedSession {
  id: string;
  mfaVerified: boolean;
  expiresAt: Date;
}

declare module 'express-serve-static-core' {
  interface Request {
    admin?: AuthenticatedAdmin;
    adminSession?: AuthenticatedSession;
    requestId?: string;
  }
}
