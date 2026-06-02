import NextAuth, { NextAuthOptions, Session } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { logActivity } from '@/lib/activity';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) return null;

        // Block suspended users
        if (user.status === 'SUSPENDED') {
          await logActivity({ userId: user.id, type: 'LOGIN', action: '차단된 계정 로그인 시도 (정지됨)' });
          throw new Error('이 계정은 관리자에 의해 정지되었습니다.');
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.password);
        if (!isPasswordValid) return null;

         // Return all fields required by NextAuth User type
         return {
           id: user.id,
           email: user.email,
           name: user.name ?? '',
           role: user.role,
           plan: user.plan,
           company: user.company,
             canInitiateIsmsReview: user.can_initiate_isms_review ?? false,
             mustChangePassword: user.mustChangePassword ?? false,
             isSecurityOfficer: user.isSecurityOfficer ?? false,
           } as any;
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60, // 1 hour
  },
  callbacks: {
    async signIn({ user }) {
      if (user?.id) {
        await logActivity({
          userId: user.id,
          type: 'LOGIN',
          action: '로그인 성공',
        }).catch(() => {});
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        const u = user as any;
        token.id = u.id;
        token.role = u.role;
        token.plan = u.plan;
        token.company = u.company ?? null;
        token.canInitiateIsmsReview = u.canInitiateIsmsReview ?? false;
        token.mustChangePassword = u.mustChangePassword ?? false;
        token.isSecurityOfficer = u.isSecurityOfficer ?? false;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.plan = token.plan as string;
        session.user.company = token.company as string | null;
        session.user.canInitiateIsmsReview = token.canInitiateIsmsReview as boolean;
        session.user.mustChangePassword = token.mustChangePassword as boolean;
        session.user.isSecurityOfficer = token.isSecurityOfficer as boolean;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export default authOptions;
