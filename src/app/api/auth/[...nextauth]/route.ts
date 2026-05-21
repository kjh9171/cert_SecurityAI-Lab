import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';

// route.ts는 handler만 export (authOptions는 lib/auth.ts에서 import)
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
