// ============================================================
// 인증 시스템 추가 구현
// 1. 회원가입 시 이메일 인증 발송
// 2. 이메일 인증 확인 API
// 3. 비밀번호 재설정 (요청 + 확인)
// 4. OAuth (Google) 로그인 연동
// ============================================================

import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { sendVerificationEmail } from './resend-email';

// OAuth 클라이언트 ID/Secret은 환경변수에서 로드
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

const providers = [
  // Google OAuth (환경변수 있을 때만 활성화)
  ...(googleClientId && googleClientSecret
    ? [
        GoogleProvider({
          clientId: googleClientId,
          clientSecret: googleClientSecret,
          authorization: {
            params: {
              prompt: 'consent',
              access_type: 'offline',
              response_type: 'code',
            },
          },
        }),
      ]
    : []),

  // 이메일/비밀번호 인증
  CredentialsProvider({
    name: 'credentials',
    credentials: {
      email: { label: '이메일', type: 'email' },
      password: { label: '비밀번호', type: 'password' },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) return null;

      const user = await prisma.user.findUnique({
        where: { email: credentials.email as string },
      });

      if (!user || !user.hashedPassword) return null;

      // 이메일 미인증 사용자 차단
      if (user.status === 'PENDING_VERIFICATION') {
        throw new Error('이메일 인증이 완료되지 않았습니다. 이메일을 확인해주세요.');
      }

      // 비활성 계정 차단
      if (!user.isActive) {
        throw new Error('비활성화된 계정입니다. 관리자에게 문의하세요.');
      }

      const isValid = await bcrypt.compare(
        credentials.password as string,
        user.hashedPassword
      );

      if (!isValid) return null;

      await prisma.user.update({
        where: { id: user.id },
        data: { updatedAt: new Date() },
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        plan: user.planType,
      };
    },
  }),
];

export const authOptions = {
  providers,

  session: {
    strategy: 'jwt' as const,
    maxAge: 30 * 24 * 60 * 60, // 30일
  },

  pages: {
    signIn: '/login',
    error: '/login', // 에러 발생 시 리디렉션
  },

  callbacks: {
    async jwt({ token, user, account, profile }: { token: any; user?: any; account?: any; profile?: any }) {
      if (user) {
        token.id = user.id;
        // DB에서 최신 역할/플랜 조회 (OAuth 포함 모든 로그인 방식 대응)
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { role: true, planType: true },
          });
          if (dbUser) {
            token.role = dbUser.role;
            token.plan = dbUser.planType;
          }
        } catch (err) {
          console.error('JWT callback DB query failed:', err);
          token.role = user.role || token.role;
          token.plan = user.plan || token.plan;
        }
      }
      // OAuth 프로필 정보 저장
      if (account && profile) {
        token.oauthProvider = account.provider;
      }
      return token;
    },
    async session({ session, token }: { session: any; token: any }) {
      if (token && session.user) {
        session.user.id = token.sub || token.id;
        session.user.role = token.role || 'USER';
        session.user.plan = token.plan || 'FREE';
      }
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET || 'fallback-secret-change-me',

  // CSRF 보호 설정
  cookies: {
    sessionToken: {
      name: '__Secure-next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax' as const,
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
};

const { handlers, auth, signIn, signOut } = NextAuth(authOptions);
export { handlers, auth, signIn, signOut };