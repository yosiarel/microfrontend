import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import type { SessionRole } from "@cheerfully/shared/lib/rbac";

interface AuthResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      avatar?: string | null;
      role: SessionRole;
    };
    accessToken: string;
  };
}

const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!authSecret) {
  throw new Error('AUTH_SECRET or NEXTAUTH_SECRET must be configured.');
}
if (!apiUrl) throw new Error('NEXT_PUBLIC_API_URL must be configured.');
if (!googleClientId || !googleClientSecret) {
  throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured.');
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        try {
          const res = await fetch(
            `${apiUrl}/auth/login`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: credentials.email,
                password: credentials.password,
              }),
            }
          );

          const data = (await res.json()) as AuthResponse;

          if (!res.ok || !data.success) return null;

          // Return the user object that will be available in the JWT callback
          return {
            id: data.data.user.id,
            name: data.data.user.name,
            email: data.data.user.email,
            image: data.data.user.avatar,
            role: data.data.user.role,
            accessToken: data.data.accessToken,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // For Google OAuth: create/find user on backend
      if (account?.provider === "google") {
        try {
          const res = await fetch(
            `${apiUrl}/auth/google`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: user.email,
                name: user.name,
                avatar: user.image,
                providerId: account.providerAccountId,
              }),
            }
          );

          const data = (await res.json()) as AuthResponse;
          if (!res.ok || !data.success) {
            console.error('[Google OAuth] Backend responded with error:', res.status, data);
            return false;
          }

          // Attach backend data to the user object
          user.id = data.data.user.id;
          user.role = data.data.user.role;
          user.accessToken = data.data.accessToken;

          return true;
        } catch (error) {
          console.error('[Google OAuth] Failed to synchronize user with backend:', error);
          return false;
        }
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        if (user.role) token.role = user.role;
        if (user.accessToken) token.accessToken = user.accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as SessionRole;
        session.user.accessToken = token.accessToken as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  secret: authSecret,
});
