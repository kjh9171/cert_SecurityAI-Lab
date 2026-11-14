import { NextAuthOptions, Session, User } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import GitHubProvider from 'next-auth/providers/github';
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
            emailVerified: user.emailVerified,
            role: user.role,
            plan: user.plan,
            company: user.company,
            canInitiateIsmsReview: user.can_initiate_isms_review ?? false,
            mustChangePassword: user.mustChangePassword ?? false,
            isSecurityOfficer: user.isSecurityOfficer ?? false,
          } as User;
       },
     }),
      ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? [GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            authorization: {
              params: {
                scope: 'openid email profile',
                access_type: 'offline',
                prompt: 'consent',
              },
            },
          })]
        : []),
      ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        ? [GitHubProvider({
            clientId: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET,
            authorization: {
              params: {
                scope: 'read:user user:email',
              },
            },
          })]
        : []),
   ],
  session: {
    strategy: 'jwt',
    // 세션 쿠키 자체는 30일 유지되지만, 토큰 안의 클레임(플랜/역할/… )은 아래
    // jwt 콜백이 1시간 주기로 DB에서 재조회하여 갱신한다.
    // → 결제 승인·플랜 변경·관리자 제재 직후에도 재로그인 없이 반영된다.
    maxAge: 60 * 60 * 24 * 30, // 30 days
  },
  callbacks: {
    async signIn({ user, account }) {
      // Handle OAuth providers - create user if doesn't exist
      if (account?.provider === 'google' || account?.provider === 'github') {
        if (!user?.email) return false;
        
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email },
        });
        
        if (!existingUser) {
          // Create new user from OAuth
          const newUser = await prisma.user.create({
            data: {
              email: user.email,
              name: user.name ?? user.email.split('@')[0],
              image: user.image ?? null,
              role: 'USER',
              plan: 'FREE',
              password: '', // OAuth users don't have password
            },
          });
          // Update user object with new ID
          user.id = newUser.id;
          user.role = newUser.role;
          user.plan = newUser.plan;
          user.company = newUser.company;
          user.canInitiateIsmsReview = newUser.can_initiate_isms_review ?? false;
          user.mustChangePassword = newUser.mustChangePassword ?? false;
          user.isSecurityOfficer = newUser.isSecurityOfficer ?? false;
        } else {
          // Update existing user with OAuth info
          user.id = existingUser.id;
          user.name = existingUser.name ?? user.name; // Preserve DB name over OAuth name
          user.role = existingUser.role;
          user.plan = existingUser.plan;
          user.company = existingUser.company;
          user.canInitiateIsmsReview = existingUser.can_initiate_isms_review ?? false;
          user.mustChangePassword = existingUser.mustChangePassword ?? false;
          user.isSecurityOfficer = existingUser.isSecurityOfficer ?? false;
          
          // Update avatar if not set
          if (user.image && !existingUser.image) {
            await prisma.user.update({
              where: { id: existingUser.id },
              data: { image: user.image },
            }).catch(() => {});
          }
        }
        
        // Block suspended users
        const dbUser = await prisma.user.findUnique({ where: { email: user.email! } });
        if (dbUser?.status === 'SUSPENDED') {
          await logActivity({ userId: dbUser.id, type: 'LOGIN', action: '차단된 계정 로그인 시도 (정지됨)' });
          return false;
        }
      }
      
      if (user?.id) {
        await logActivity({
          userId: user.id,
          type: 'LOGIN',
          action: '로그인 성공',
        }).catch(() => {});
      }
      return true;
    },
    async jwt({ token, user, trigger }) {
      const now = Date.now();
      const claimTtl = 60 * 60 * 1000; // 1h
      const claimsStale = typeof token.exp !== 'number' || token.exp < now + 60 * 1000;

      if (user) {
        // fresh sign-in
        const u = user as unknown as { id: string; name?: string | null; image?: string | null; role?: string; plan?: string; company?: string | null; canInitiateIsmsReview?: boolean; mustChangePassword?: boolean; isSecurityOfficer?: boolean; emailVerified?: Date | null; status?: string };
        token.id = u.id;
        token.name = u.name ?? null;
        token.picture = u.image ?? null;
        token.role = u.role ?? 'USER';
        token.plan = u.plan ?? 'FREE';
        token.company = u.company ?? null;
        token.canInitiateIsmsReview = u.canInitiateIsmsReview ?? false;
        token.mustChangePassword = u.mustChangePassword ?? false;
        token.isSecurityOfficer = u.isSecurityOfficer ?? false;
        token.emailVerified = u.emailVerified ?? null;
        token.status = u.status ?? 'ACTIVE';
        token.exp = now + claimTtl;
        return token;
      }

      // 세션 갱신(클라이언트 update() → trigger:'update') 또는 클레임 만료 시
      // DB에서 재조회 → 플랜/역할 변경이 재로그인 없이 반영된다.
      if (trigger === 'update' || claimsStale) {
        if (token.sub) {
          const dbUser = await prisma.user.findUnique({ where: { id: token.sub } }).catch(() => null);
          if (dbUser) {
            token.name = dbUser.name ?? token.name ?? null;
            token.picture = dbUser.image ?? token.picture ?? null;
            token.role = dbUser.role ?? 'USER';
            token.plan = dbUser.plan ?? 'FREE';
            token.company = dbUser.company ?? null;
            token.canInitiateIsmsReview = dbUser.can_initiate_isms_review ?? false;
            token.mustChangePassword = dbUser.mustChangePassword ?? false;
            token.isSecurityOfficer = dbUser.isSecurityOfficer ?? false;
            token.emailVerified = dbUser.emailVerified ?? null;
            token.status = dbUser.status ?? 'ACTIVE';
          } else {
            // 계정 삭제 → 권한 전부 해지 (API는 DB 조회로 401 처리)
            token.role = 'USER';
            token.plan = 'FREE';
            token.canInitiateIsmsReview = false;
            token.mustChangePassword = false;
            token.emailVerified = null;
            token.status = 'DELETED';
          }
        }
        token.exp = now + claimTtl;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.image = token.picture as string | null;
        session.user.role = token.role as string;
        session.user.plan = token.plan as string;
        session.user.company = token.company as string | null;
        session.user.canInitiateIsmsReview = token.canInitiateIsmsReview as boolean;
        session.user.mustChangePassword = token.mustChangePassword as boolean;
        session.user.isSecurityOfficer = token.isSecurityOfficer as boolean;
        session.user.emailVerified = token.emailVerified as Date | null | undefined;
        session.user.exp = typeof token.exp === 'number' ? token.exp : undefined;
        session.user.status = (token.status as string | undefined) ?? 'ACTIVE';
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
