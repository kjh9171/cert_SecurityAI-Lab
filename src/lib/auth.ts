import { NextAuthOptions, User } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { Adapter } from 'next-auth/adapters';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// NextAuth 설정 파일 (route.ts 타입 충돌 방지용 분리)
export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials): Promise<User | null> {
        if (!credentials?.email || !credentials?.password) return null;

        // DB에서 유저 조회
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) return null;

        // 비밀번호 검증
        const isPasswordValid = await bcrypt.compare(credentials.password, user.password);
        if (!isPasswordValid) return null;

         return {
           id: user.id,
           email: user.email,
           name: user.name,
           role: user.role,
           plan: user.plan,
           canInitiateIsmsReview: user.can_initiate_isms_review || false, // New permission flag
           mustChangePassword: user.mustChangePassword || false,
         } as User & { role: string; plan: string; canInitiateIsmsReview?: boolean; mustChangePassword?: boolean };
       },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60, // 1 hour
  },
   callbacks: {
     // JWT에 role, plan, canInitiateIsmsReview, mustChangePassword 저장
     async jwt({ token, user }) {
       if (user) {
         const u = user as User & { role: string; plan: string; canInitiateIsmsReview?: boolean; mustChangePassword?: boolean };
         token.id = u.id;
         token.role = u.role;
         token.plan = u.plan;
         token.canInitiateIsmsReview = u.canInitiateIsmsReview ?? false;
         token.mustChangePassword = u.mustChangePassword ?? false;
       }
       return token;
     },
     // 세션에 JWT 데이터 반영
     async session({ session, token }) {
       if (session.user) {
         session.user.id = token.id as string;
         session.user.role = token.role as string;
         session.user.plan = token.plan as string;
         session.user.canInitiateIsmsReview = token.canInitiateIsmsReview as boolean;
         session.user.mustChangePassword = token.mustChangePassword as boolean;
       }
       return session;
     },
   },
  pages: {
    signIn: '/auth/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
