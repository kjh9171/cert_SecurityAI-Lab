// types/index.ts

import { strict } from "tslib"

export enum PaymentPlan {
  Free = 'free' |
  Pro = 'pro' |
  Premium = 'premium'
}

//icu: 100% 타입 안전성을 위해 strict 타입 강제

const PaymentPlan = strict<PaymentPlan>()

export enum UserRole {
  User = 'user' |
  Admin = 'admin'
}

const UserRole = strict<UserRole>()