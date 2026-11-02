'use client';

import { useAuthSession, useSignOut } from '@/hooks/use-auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function AdminHeader() {
  const { data: session } = useAuthSession();
  const router = useRouter();
  const { mutate: signOut } = useSignOut({
    success: 'Đã đăng xuất',
  });

  const handleSignOut = () => {
    signOut();
  };

  return (
    <header className="h-16 border-b border-border bg-card/60 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-2">
        <h1 className="text-sm font-medium text-muted-foreground">
          Bảng điều khiển quản trị
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
          Admin
        </Badge>

        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={session?.user?.image || undefined} />
            <AvatarFallback>
              {(session?.user?.name || 'A').charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block text-left text-xs">
            <p className="font-medium text-foreground">{session?.user?.name || 'Admin User'}</p>
            <p className="text-muted-foreground">{session?.user?.email || ''}</p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={handleSignOut}
          title="Đăng xuất"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
