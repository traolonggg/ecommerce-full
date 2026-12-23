// Helper dùng chung cho admin panel

export const formatVnd = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    Number(val) || 0,
  );

/** Chuyển chuỗi tiếng Việt thành slug: "Điện thoại" → "dien-thoai" */
const DIACRITICS = /\p{M}/gu;

export const slugify = (input: string) =>
  input
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Sinh mã ngẫu nhiên, bỏ các ký tự dễ nhầm (0/O, 1/I) */
export const generateRandomCode = (length = 8, prefix = '') => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  const body = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return prefix ? `${prefix.toUpperCase()}-${body}` : body;
};

type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive';

// Khớp enum OrderStatus của backend (chữ thường)
export const ORDER_STATUSES: Record<
  string,
  { label: string; variant: BadgeVariant; color: string }
> = {
  pending: { label: 'Chờ xử lý', variant: 'outline', color: 'bg-amber-500' },
  confirmed: { label: 'Đã xác nhận', variant: 'default', color: 'bg-blue-500' },
  processing: { label: 'Đang chuẩn bị', variant: 'secondary', color: 'bg-indigo-500' },
  shipping: { label: 'Đang vận chuyển', variant: 'secondary', color: 'bg-purple-500' },
  delivered: { label: 'Đã giao hàng', variant: 'default', color: 'bg-emerald-500' },
  completed: { label: 'Hoàn tất', variant: 'default', color: 'bg-emerald-700' },
  cancelled: { label: 'Đã huỷ', variant: 'destructive', color: 'bg-rose-500' },
  refunded: { label: 'Đã hoàn tiền', variant: 'destructive', color: 'bg-gray-500' },
};

export const PAYMENT_STATUSES: Record<string, string> = {
  unpaid: 'Chưa thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
};

export const getOrderStatus = (status?: string) =>
  ORDER_STATUSES[status ?? ''] ?? {
    label: status ?? '—',
    variant: 'secondary' as const,
    color: 'bg-gray-500',
  };

/**
 * Khớp `VALID_TRANSITIONS` ở backend (`order-state-machine.ts`). Dùng để
 * lọc dropdown đổi trạng thái đơn ở trang admin, tránh cho admin chọn một
 * bước nhảy cóc rồi mới bị backend từ chối (ví dụ pending -> shipping).
 */
const ORDER_VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipping', 'cancelled'],
  shipping: ['delivered', 'cancelled'],
  delivered: ['completed'],
  completed: ['refunded'],
  cancelled: [],
  refunded: [],
};

/** Các trạng thái admin được phép chọn tiếp theo, kèm chính trạng thái hiện tại. */
export const getSelectableOrderStatuses = (currentStatus?: string): string[] => {
  const current = currentStatus ?? 'pending';
  const next = ORDER_VALID_TRANSITIONS[current] ?? [];
  return [current, ...next];
};

export const formatDateTime = (d?: string | null) =>
  d
    ? new Date(d).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const apiErrorMessage = (err: unknown, fallback: string) => {
  const msg = (err as { response?: { data?: { message?: string | string[] } } })
    ?.response?.data?.message;
  return Array.isArray(msg) ? msg.join(', ') : msg || fallback;
};
