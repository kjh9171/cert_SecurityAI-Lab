// NextAuth 세션/토큰에 커스텀 필드(role, plan, canInitiateIsmsReview, mustChangePassword) 타입 선언
import { DefaultSession, DefaultUser } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      plan: string;
      canInitiateIsmsReview: boolean;
      mustChangePassword: boolean;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: string;
    plan: string;
    canInitiateIsmsReview: boolean;
    mustChangePassword: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    role: string;
    plan: string;
    canInitiateIsmsReview: boolean;
    mustChangePassword: boolean;
  }
}
