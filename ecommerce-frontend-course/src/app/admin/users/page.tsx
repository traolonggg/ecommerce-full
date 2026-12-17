'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Trash2, Shield, User as UserIcon, Loader2, Eye, Calendar, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';

import { adminService } from '@/services/admin.services';
import type { User } from '@/types/api.types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page, searchTerm],
    queryFn: () =>
      adminService.getUsers({
        page,
        limit: 10,
        search: searchTerm.trim() || undefined,
      }),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      adminService.updateUserRole(id, role),
    onSuccess: (updated) => {
      toast.success('Đã cập nhật vai trò người dùng');
      if (selectedUser && selectedUser.id === updated.id) {
        setSelectedUser(updated);
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật vai trò');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => {
      toast.success('Đã xoá người dùng');
      setSelectedUser(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể xoá người dùng');
    },
  });

  const users = data?.items || [];
  const total = data?.totalItems || 0;
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Quản lý người dùng
          </h2>
          <p className="text-sm text-muted-foreground">
            Danh sách tất cả tài khoản trong hệ thống ({total} người dùng)
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên hoặc email..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              Không tìm thấy người dùng nào
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Người dùng</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Ngày tạo</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((u: User) => (
                    <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={u.image || undefined} />
                          <AvatarFallback>
                            {(u.name || 'U').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-semibold text-foreground">{u.name}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-4 py-3">
                        {u.role === 'admin' ? (
                          <Badge className="bg-primary/10 text-primary border-primary/20 gap-1">
                            <Shield className="h-3 w-3" /> Admin
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="gap-1">
                            <UserIcon className="h-3 w-3" /> Customer
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString('vi-VN')
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            title="Xem chi tiết người dùng"
                            onClick={() => setSelectedUser(u)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            disabled={updateRoleMutation.isPending}
                            onClick={() => {
                              const nextRole = u.role === 'admin' ? 'customer' : 'admin';
                              if (
                                confirm(
                                  `Bạn muốn chuyển vai trò của "${u.name}" thành ${nextRole}?`,
                                )
                              ) {
                                updateRoleMutation.mutate({ id: u.id, role: nextRole });
                              }
                            }}
                          >
                            {u.role === 'admin' ? 'Hạ xuống Customer' : 'Nâng lên Admin'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            title="Xoá người dùng"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                              if (confirm(`Bạn có chắc muốn xoá tài khoản "${u.email}"?`)) {
                                deleteMutation.mutate(u.id);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4 mt-4">
              <span className="text-sm text-muted-foreground">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trang trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal chi tiết người dùng */}
      <Dialog open={selectedUser !== null} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Chi tiết người dùng</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/40 border border-border">
                <Avatar className="h-14 w-14">
                  <AvatarImage src={selectedUser.image || undefined} />
                  <AvatarFallback className="text-lg">
                    {(selectedUser.name || 'U').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-base font-bold text-foreground">{selectedUser.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    {selectedUser.role === 'admin' ? (
                      <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 text-xs">
                        <Shield className="h-3 w-3" /> Admin
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <UserIcon className="h-3 w-3" /> Customer
                      </Badge>
                    )}
                    {selectedUser.emailVerified && (
                      <Badge variant="outline" className="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-[10px]">
                        Đã xác minh email
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Mail className="h-4 w-4" /> Email:
                  </span>
                  <span className="font-medium text-foreground">{selectedUser.email}</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Phone className="h-4 w-4" /> Số điện thoại:
                  </span>
                  <span className="font-medium text-foreground">{selectedUser.phone || 'Chưa cập nhật'}</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4" /> Ngày đăng ký:
                  </span>
                  <span className="font-medium text-foreground">
                    {selectedUser.createdAt
                      ? new Date(selectedUser.createdAt).toLocaleDateString('vi-VN', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-card border border-border">
                  <span className="text-muted-foreground">Mã ID:</span>
                  <span className="font-mono text-xs text-muted-foreground truncate max-w-[200px]">
                    {selectedUser.id}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const nextRole = selectedUser.role === 'admin' ? 'customer' : 'admin';
                    if (confirm(`Đổi vai trò thành ${nextRole}?`)) {
                      updateRoleMutation.mutate({ id: selectedUser.id, role: nextRole });
                    }
                  }}
                  disabled={updateRoleMutation.isPending}
                >
                  {selectedUser.role === 'admin' ? 'Hạ xuống Customer' : 'Nâng lên Admin'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setSelectedUser(null)}>
                  Đóng
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
