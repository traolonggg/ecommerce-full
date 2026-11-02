'use client';

import { ReactNode } from 'react';
import { useAuthSession } from '@/hooks/use-auth';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { AdminHeader } from '@/components/admin/admin-header';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { data: session, isLoading } = useAuthSession();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Check admin role
  if (!session?.isAuthenticated || session.user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-md w-full text-center space-y-4 p-8 border border-border rounded-2xl bg-card shadow-sm">
          <div className="h-14 w-14 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Quyền truy cập bị từ chối</h2>
          <p className="text-sm text-muted-foreground">
            Bạn cần tài khoản Quản trị viên (Admin) để truy cập trang này. Vui lòng đăng nhập bằng tài khoản có quyền quản trị.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button asChild variant="outline">
              <Link href="/">Về trang chủ</Link>
            </Button>
            <Button asChild>
              <Link href="/auth/signin">Đăng nhập</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/20">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader />
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

