import { DefaultSession, DefaultUser } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      plan: string;
      company: string | null;
      canInitiateIsmsReview: boolean;
      mustChangePassword: boolean;
      isSecurityOfficer: boolean;
      emailVerified: Date | null | undefined;
      /** 토큰 내 클레임 갱신 시각 (epoch ms) — 만료 시 세션 자동 리프레시 신호 */
      exp?: number;
      /** 계정 상태 (ACTIVE | SUSPENDED | DELETED) */
      status?: string;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: string;
    plan: string;
    company: string | null;
    canInitiateIsmsReview: boolean;
    mustChangePassword: boolean;
    isSecurityOfficer: boolean;
    emailVerified: Date | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    role: string;
    plan: string;
    company: string | null;
    canInitiateIsmsReview: boolean;
    mustChangePassword: boolean;
    isSecurityOfficer: boolean;
    emailVerified: Date | null | undefined;
    /** 클레임 갱신 시각 (epoch ms) — middleware가 staleness 판단에 사용 */
    exp?: number;
    /** 계정 상태 (ACTIVE | SUSPENDED | DELETED) */
    status?: string;
  }
}
