// 인증된 사용자 전용 레이아웃 - AppLayout으로 래핑
import { AppLayout } from '@/components/layout/AppLayout';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
