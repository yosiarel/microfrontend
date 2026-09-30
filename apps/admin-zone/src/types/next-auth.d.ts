import "next-auth";
import { DefaultSession } from "next-auth";
import type { SessionRole } from "@cheerfully/shared/lib/rbac";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: SessionRole;
      accessToken: string;
    } & DefaultSession["user"];
  }

  interface User {
    role?: SessionRole;
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: SessionRole;
    accessToken: string;
  }
}
