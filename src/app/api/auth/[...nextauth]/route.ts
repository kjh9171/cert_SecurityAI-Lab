// ============================================================
// NextAuth v5 API 라우트 - 인증 엔드포인트
// ============================================================

import { init } from '@auth/nextjs/server'
import { authOptions } from '@/lib/auth'

export const { GET, POST } = init(authOptions)
