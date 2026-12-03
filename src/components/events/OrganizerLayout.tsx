import { ReactNode } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/contexts/UnifiedAuthProvider';

export function OrganizerLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <DashboardLayout userName={user?.displayName || 'User'} email={user?.email || ''}>{children}</DashboardLayout>;
}
