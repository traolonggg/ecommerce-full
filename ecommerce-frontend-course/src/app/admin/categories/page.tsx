'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Edit, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { productService } from '@/services/product.services';
import type { Category } from '@/types/api.types';
import { apiErrorMessage, slugify } from '@/lib/admin/admin-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface TreeNode extends Category {
  children: TreeNode[];
  depth: number;
}

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  parentId: '' as string,
  displayOrder: 0,
  isActive: true,
};

function buildTree(list: Category[]): TreeNode[] {
  const byId = new Map<number, TreeNode>();
  list.forEach((c) => byId.set(c.id, { ...c, children: [], depth: 0 }));

  const roots: TreeNode[] = [];
  byId.forEach((node) => {
    const parent = node.parentId != null ? byId.get(node.parentId) : undefined;
    if (parent && parent.id !== node.id) parent.children.push(node);
    else roots.push(node);
  });

  const assignDepth = (nodes: TreeNode[], depth: number) => {
    nodes.sort(
      (a, b) =>
        (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.id - b.id,
    );
    nodes.forEach((n) => {
      n.depth = depth;
      assignDepth(n.children, depth + 1);
    });
  };
  assignDepth(roots, 0);
  return roots;
}

function flatten(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap((n) => [n, ...flatten(n.children)]);
}

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => productService.getCategories(),
  });

  const tree = useMemo(() => buildTree(categories), [categories]);
  const rows = useMemo(() => flatten(tree), [tree]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || slugify(form.name),
        description: form.description.trim() || undefined,
        parentId: form.parentId ? Number(form.parentId) : undefined,
        displayOrder: Number(form.displayOrder) || 0,
        isActive: form.isActive,
      };
      return editing
        ? productService.updateCategory(editing.id, payload)
        : productService.createCategory(payload);
    },
    onSuccess: () => {
      toast.success(editing ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục mới');
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Có lỗi xảy ra khi lưu danh mục')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => productService.deleteCategory(id),
    onSuccess: () => {
      toast.success('Đã xoá danh mục');
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể xoá danh mục')),
  });

  const openCreate = (parent?: TreeNode) => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, parentId: parent ? String(parent.id) : '' });
    setIsDialogOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({
      name: c.name,
      slug: c.slug || '',
      description: c.description || '',
      parentId: c.parentId != null ? String(c.parentId) : '',
      displayOrder: c.displayOrder ?? 0,
      isActive: c.isActive ?? true,
    });
    setIsDialogOpen(true);
  };

  const toggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // Danh mục không thể chọn làm cha: chính nó và con cháu của nó
  const forbiddenIds = useMemo(() => {
    if (!editing) return new Set<number>();
    const out = new Set<number>();
    const walk = (nodes: TreeNode[]) =>
      nodes.forEach((n) => {
        if (n.id === editing.id) {
          out.add(n.id);
          const mark = (children: TreeNode[]) =>
            children.forEach((c) => {
              out.add(c.id);
              mark(c.children);
            });
          mark(n.children);
        } else walk(n.children);
      });
    walk(tree);
    return out;
  }, [editing, tree]);

  const rowsVisible = useMemo(() => {
    const hiddenByCollapse = new Set<number>();
    const walk = (parentId: number | null | undefined, hide: boolean) =>
      categories.forEach((c) => {
        const isChild = (c.parentId ?? null) === (parentId ?? null);
        if (!isChild) return;
        if (hide) hiddenByCollapse.add(c.id);
        walk(c.id, hide || collapsed.has(c.id));
      });
    walk(null, false);
    return rows.filter((r) => !hiddenByCollapse.has(r.id));
  }, [rows, categories, collapsed]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Quản lý danh mục</h2>
          <p className="text-sm text-muted-foreground">
            Cây danh mục cha – con, dùng để dựng menu cửa hàng ({categories.length} danh mục)
          </p>
        </div>
        <Button onClick={() => openCreate()} className="gap-2">
          <Plus className="h-4 w-4" /> Thêm danh mục
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách danh mục</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : rowsVisible.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">Chưa có danh mục nào</div>
          ) : (
            <ul className="divide-y divide-border">
              {rowsVisible.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-2 py-2.5 hover:bg-muted/30 transition-colors rounded-md px-2"
                >
                  <div style={{ width: c.depth * 22 }} className="shrink-0" />
                  {c.children.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => toggle(c.id)}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={collapsed.has(c.id) ? 'Mở rộng' : 'Thu gọn'}
                    >
                      {collapsed.has(c.id) ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  ) : (
                    <span className="w-4" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground truncate">{c.name}</span>
                      {c.isActive === false && <Badge variant="secondary">Ẩn</Badge>}
                      {c.depth > 0 && (
                        <span className="text-[11px] text-muted-foreground">#{c.id}</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      <span className="font-mono">{c.slug}</span>
                      {c.description ? ` · ${c.description}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Thêm danh mục con"
                      aria-label="Thêm danh mục con"
                      onClick={() => openCreate(c)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Sửa"
                      aria-label="Sửa"
                      onClick={() => openEdit(c)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      title="Xoá"
                      aria-label="Xoá"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        const msg =
                          c.children.length > 0
                            ? `Danh mục "${c.name}" có ${c.children.length} danh mục con. Vẫn xoá?`
                            : `Bạn có chắc muốn xoá danh mục "${c.name}"?`;
                        if (confirm(msg)) deleteMutation.mutate(c.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.name.trim()) return toast.error('Vui lòng nhập tên danh mục');
              saveMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            <div className="space-y-2">
              <Label htmlFor="catName">Tên danh mục *</Label>
              <Input
                id="catName"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ví dụ: Thiết bị điện tử"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="catSlug">Slug</Label>
                <Input
                  id="catSlug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder={slugify(form.name) || 'thiet-bi-dien-tu'}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="catParent">Danh mục cha</Label>
                <select
                  id="catParent"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={form.parentId}
                  onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                >
                  <option value="">— Không có (danh mục gốc) —</option>
                  {rows
                    .filter((c) => !forbiddenIds.has(c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {'— '.repeat(c.depth)}
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="catDesc">Mô tả</Label>
              <Textarea
                id="catDesc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                placeholder="Mô tả danh mục..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4 items-end">
              <div className="space-y-2">
                <Label htmlFor="catOrder">Thứ tự hiển thị</Label>
                <Input
                  id="catOrder"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                />
              </div>
              <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <Label htmlFor="catActive">Hiển thị</Label>
                <Switch
                  id="catActive"
                  checked={form.isActive}
                  onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Đang lưu...' : 'Lưu danh mục'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
