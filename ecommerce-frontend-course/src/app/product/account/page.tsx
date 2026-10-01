import { AccountPage } from '@/components/account';
import { Suspense } from 'react';

export default function ProductAccountPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-muted-foreground">Đang tải...</div>}>
      <AccountPage />
    </Suspense>
  );
}
