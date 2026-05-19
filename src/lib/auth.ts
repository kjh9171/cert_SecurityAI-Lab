import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { prisma } from './prisma'
import { PlanType } from '@prisma/client'
import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'

const JWT_SECRET = process.env.JWT_SECRET || 'secuaudit-secret-key-2026'

// NextAuth v5 설정
export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || JWT_SECRET,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        try {
          const user = await prisma.user.findUnique({ where: { email: credentials.email as string } })
          
          if (!user || !user.hashedPassword) return null
          
          const isValidPassword = await bcrypt.compare(credentials.password as string, user.hashedPassword)
          if (!isValidPassword) return null
          
          // lastLoginAt 업데이트
          await prisma.user.update({
            where: { id: user.id },
            data: { 
              lastLoginAt: new Date(),
              loginCount: user.loginCount + 1,
            }
          })
          
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            planType: user.planType,
          }
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = (user as any).role
        token.planType = (user as any).planType
        token.id = (user as any).id
      }
      if (trigger === 'update' && session) {
        token = { ...token, ...session }
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        const sessionUser = session.user as any
        const tokenData = token as any
        sessionUser.role = tokenData.role
        sessionUser.planType = tokenData.planType
        sessionUser.id = tokenData.id
      }
      return session
    }
  }
})

export interface TokenPayload {
  id: string
  email: string
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN'
  planType?: PlanType
}

// 비밀번호 해싱
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

// 로그인 처리
export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } })
  
  if (!user) throw new Error('이메일을 찾을 수 없습니다.')
  
  const isValidPassword = await bcrypt.compare(password, user.hashedPassword || '')
  if (!isValidPassword) throw new Error('비밀번호가 올바르지 않습니다.')
  
  // JWT 토큰 생성
  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    planType: user.planType
  }
  
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
  
  // 세션 업데이트 (lastLoginAt)
  await prisma.user.update({
    where: { id: user.id },
    data: { 
      lastLoginAt: new Date(),
      loginCount: user.loginCount + 1,
    }
  })
  
  return { 
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planType: user.planType,
      loginCount: user.loginCount + 1
    },
    token
  }
}

// 회원가입 (이메일/비밀번호)
export async function register(email: string, password: string, name?: string) {
  // 이메일 중복 확인
  const existingUser = await prisma.user.findUnique({ where: { email } })
  if (existingUser) {
    throw new Error('이미 사용 중인 이메일입니다.')
  }
  
  // 비밀번호 해싱
  const hashedPassword = await hashPassword(password)
  
  // 유저 생성
  const user = await prisma.user.create({
    data: {
      email,
      hashedPassword,
      name: name || '사용자',
      role: 'USER',
      planType: 'FREE'
    }
  })
  
  return { 
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planType: user.planType
    },
    message: '회원가입이 완료되었습니다.'
  }
}

// 세션 검증
export async function verifySession(token: string) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload
    
    // 사용자와 토큰 정보 일치 확인
    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    
    if (!user) return null
    
    return user
  } catch (error) {
    return null
  }
}

// 현재 사용자 정보 조회
export async function getCurrentUser(token: string) {
  const user = await verifySession(token)
  if (!user) throw new Error('인증되지 않았습니다.')
  
  return user
}

// Next.js API_route 에서 사용할 인증 헤더 (Authorization Bearer 토큰 추출)
export function getAuthHeader() {
  // 이 함수는 API route 내부에서 호출될 때 사용
  // request.headers.get('authorization') 형태로 직접 호출
  return null
}

export {}

// 로그아웃 처리 (세션 무효화)
export async function logout(userId: string) {
  // 세션 정보 삭제
  await prisma.session.deleteMany({ where: { userId } })
}

// 관리자 토큰 생성 (세션 없이)
export function createAdminToken(userId: string, role: 'ADMIN' | 'SUPER_ADMIN', planType?: PlanType): string {
  const payload: TokenPayload = {
    id: userId,
    email: '', // ADMIN 이므로 이메일 불필요
    role,
    planType
  }
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' })
}

// 플랜 업그레이드
export async function upgradePlan(userId: string, newPlanType: PlanType) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  
  if (!user) throw new Error('사용자를 찾을 수 없습니다.')
  
  // 월간 최대 진단 횟수 설정
  let maxDiagnosisCount = 1
  switch (newPlanType) {
    case 'FREE':
      maxDiagnosisCount = 3 // 무료: 월 3 회
      break
    case 'STANDARD':
      maxDiagnosisCount = 5 // 표준: 월 5 회
      break
    case 'PREMIUM':
      maxDiagnosisCount = 10 // 프리미엄: 월 10 회
      break
  }
  
  await prisma.user.update({
    where: { id: userId },
    data: { 
      planType: newPlanType,
      maxDiagnosisCount,
      diagnosisResetAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 일 후 초기화
    }
  })
  
  return { 
    success: true,
    planType: newPlanType,
    maxDiagnosisCount,
    message: `플랜이 ${newPlanType} 으로 업그레이드되었습니다.`
  }
}

// 플랜 정보 조회
export function getPlanInfo(planType: PlanType): { name: string; features: string[]; price: number } {
  const plans: Record<PlanType, { name: string; features: string[]; price: number }> = {
    FREE: {
      name: '무료',
      features: ['기본 진단 3 회/월', '보고서 다운로드', '이메일 지원'],
      price: 0
    },
    STANDARD: {
      name: '표준',
      features: ['무제한 진단', '우선 지원', 'ISMS Gap 분석', 'API 접근'],
      price: 29800
    },
    PREMIUM: {
      name: '프리미엄',
      features: ['전체 자산 관리', '관리자 대시보드', '맞춤 GAP 분석', 'API 연동', '우선 지원'],
      price: 79800
    }
  }
  
  return plans[planType]
}

