import AdminLayout from '@/components/admin/AdminLayout';

// ============================================================
// Admin Layout - Wraps all admin pages with sidebar navigation
// ============================================================
export default function AdminPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminLayout>{children}</AdminLayout>;
}
