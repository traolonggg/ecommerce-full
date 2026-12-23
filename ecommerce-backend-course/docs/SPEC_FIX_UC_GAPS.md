# Spec sửa lỗi lệch Use Case (đối chiếu UsecaseReport.txt)

**Trạng thái**: Chờ duyệt — chưa implement
**Phạm vi**: 6 gap phát hiện qua live-test ngày 2026-12-22/23

---

## 1. UC02.2 — Tài khoản bị khóa/xóa mềm vẫn đăng nhập được

### Hiện trạng
Login (`POST /api/auth/sign-in/email`, `sign-in/social`) hoàn toàn do **Better Auth** xử lý ở frontend (Next.js), ghi thẳng vào DB dùng chung. Better Auth chỉ kiểm tra `account.password` khớp — **không biết** cột `user.deleted_at` mà backend NestJS dùng để đánh dấu khóa/xóa mềm.

**Bằng chứng**: Tài khoản `duckhuy207@gmail.com` bị soft-delete lúc 19:06 UTC, nhưng có session mới tạo lúc 19:07 UTC (sau khi đã bị khóa) — đăng nhập thành công bình thường.

### Theo spec UC02.2
> "Tài khoản đã bị quản trị viên khóa hoặc xóa mềm (deletedAt != null): từ chối đăng nhập với mã HTTP 403 Forbidden."

### Đề xuất fix
Thêm **Better Auth Database Hook** ở `ecommerce-frontend-course/src/lib/auth/auth.ts`:

```ts
databaseHooks: {
  session: {
    create: {
      before: async (session, ctx) => {
        const result = await pool.query(
          'SELECT "deletedAt" FROM "user" WHERE id = $1',
          [session.userId],
        );
        if (result.rows[0]?.deletedAt) {
          // Abort session creation — tài khoản đã bị khóa
          return false; // hoặc throw APIError('FORBIDDEN', ...) nếu Better Auth hỗ trợ
        }
        return { data: session };
      },
    },
  },
},
```

**File cần sửa**: `ecommerce-frontend-course/src/lib/auth/auth.ts`

### Điểm cần quyết định
- [ ] **Cách abort**: `return false` (sẽ ra lỗi generic, cần xem message Better Auth trả về có rõ ràng không) hay cần research thêm API `APIError` để trả đúng message "tài khoản đã bị khóa" cho người dùng thấy. Cần thử nghiệm trong lúc implement vì doc không ghi rõ ví dụ throw lỗi tùy chỉnh trong `before` hook.
- [ ] Áp dụng hook này cho **cả email/password lẫn Google OAuth** (vì cùng chung `session.create`) — mặc định sẽ áp dụng cho cả hai, xác nhận đây là điều bạn muốn.

---

## 2. UC09.1 — Xóa danh mục đang chứa sản phẩm không bị chặn

### Hiện trạng
`CategoryService.remove()` chỉ kiểm tra category tồn tại rồi `softDelete` ngay, không kiểm tra sản phẩm bên trong.

```ts
// category.service.ts hiện tại
async remove(id: number) {
    const exists = await this.categoryRepository.findOne({ where: { id } });
    if (!exists) apiNotFound('errors.category.notFound');
    await this.categoryRepository.softDelete(id);
    return { success: true };
}
```

### Theo spec UC09.1
> "Xóa danh mục đang chứa sản phẩm hoạt động: chặn xóa và yêu cầu chuyển sản phẩm sang danh mục khác trước."

### Đề xuất fix

```ts
async remove(id: number) {
    const exists = await this.categoryRepository.findOne({ where: { id } });
    if (!exists) apiNotFound('errors.category.notFound');

    const activeProductCount = await this.productRepository.count({
        where: { categoryId: id, isActive: true, deletedAt: IsNull() },
    });
    if (activeProductCount > 0) {
        apiBadRequest('errors.category.hasActiveProducts', { count: activeProductCount });
    }

    await this.categoryRepository.softDelete(id);
    return { success: true };
}
```

**File cần sửa**: `src/app/category/category.service.ts` (+ import `Product` repository nếu chưa có, + i18n key mới `errors.category.hasActiveProducts` ở `en/vi/errors.json`)

### Điểm cần quyết định
- [ ] Điều kiện đếm sản phẩm: chỉ tính `isActive=true` (đúng chữ "sản phẩm hoạt động" trong spec) hay tính luôn cả sản phẩm inactive? → Đề xuất: chỉ chặn nếu còn sản phẩm **active**, cho phép xóa category nếu sản phẩm trong đó đã bị admin tắt hết.
- [ ] Có cần chặn luôn khi category có **danh mục con** (subcategory) không? Spec chỉ nhắc tới sản phẩm, không nhắc category con — đề xuất **không** mở rộng phạm vi, giữ đúng spec.

---

## 3. UC08.1 — Điều kiện được đánh giá sản phẩm sai status

### Hiện trạng
`ReviewService.hasPurchasedProduct()` kiểm tra:
```sql
order.paymentStatus = 'PAID' AND order.status NOT IN ('CANCELLED')
```
→ Khách có thể review khi đơn mới **PENDING/CONFIRMED/PROCESSING/SHIPPING** (đã thanh toán nhưng CHƯA giao hàng).

### Theo spec UC08.1 (BR-06)
> "...có trạng thái orders.status = 'DELIVERED'."

### Đề xuất fix
```ts
.andWhere('order.status IN (:...allowedStatuses)', {
    allowedStatuses: [OrderStatus.DELIVERED, OrderStatus.COMPLETED],
})
```
(bỏ điều kiện `paymentStatus` vì đã ngụ ý trong việc tới được DELIVERED/COMPLETED)

**File cần sửa**: `src/app/product/review.service.ts`

### Điểm cần quyết định
- [ ] **Chỉ `DELIVERED`** (đúng y văn bản spec) hay **`DELIVERED` + `COMPLETED`** (vì COMPLETED là trạng thái sau DELIVERED theo state machine đã implement trước đó — nếu chặn cứng chỉ DELIVERED thì khách sẽ **mất quyền review** ngay khi đơn chuyển sang COMPLETED, có vẻ không hợp lý)?
  → Đề xuất chọn **DELIVERED + COMPLETED**, nhưng cần bạn xác nhận vì đây là diễn giải mở rộng so với câu chữ spec gốc.

---

## 4. UC12.1 — Dashboard không chặn from > to

### Hiện trạng
`DashboardService.resolveBounds()` tự động hoán đổi `from`/`to` nếu `from > to`, thay vì báo lỗi.

```ts
if (start > end) {
    const tmp = start; start = end; end = tmp;  // auto-swap, không reject
}
```

### Theo spec UC12.1
> "Tham số ngày bắt đầu lớn hơn ngày kết thúc (from > to): Backend trả về lỗi HTTP 400 Bad Request."

### Đề xuất fix
```ts
if (start > end) {
    apiBadRequest('errors.dashboard.fromAfterTo');
}
```
(xóa đoạn auto-swap)

**File cần sửa**: `src/app/dashboard/dashboard.service.ts` (+ i18n key `errors.dashboard.fromAfterTo`)

### Điểm cần quyết định
- [ ] Không có — đây là fix rõ ràng, đúng 1:1 với spec, không có design choice nào cần bàn.

---

## 5. UC01.2 — minPrice > maxPrice không bị từ chối

### Hiện trạng
`SearchProductDto` không có validator so sánh `minPrice` và `maxPrice`. Khi `minPrice > maxPrice`, Elasticsearch chạy query với range rỗng → trả về danh sách rỗng (không lỗi, không crash) thay vì bị ValidationPipe chặn ở tầng input.

### Theo spec UC01.2
> "Giá tối thiểu lớn hơn giá tối đa: Client hoặc ValidationPipe từ chối tham số và yêu cầu nhập lại khoảng giá hợp lệ."

### Đề xuất fix
Thêm custom validator trong `search-product.dto.ts`:
```ts
@ValidateIf((o) => o.minPrice !== undefined && o.maxPrice !== undefined)
@Validate(MinMaxPriceValidator) // custom validator: value.minPrice <= value.maxPrice
```
Hoặc đơn giản hơn, dùng `@IsNumber() @Min(0)` sẵn có + thêm 1 class-validator tùy chỉnh `@ValidatorConstraint` kiểm tra chéo 2 field.

**File cần sửa**: `src/app/product/dto/search-product.dto.ts` (+ file validator mới trong `src/shared/validators/`)

### Điểm cần quyết định
- [ ] Mức độ ưu tiên thấp — hành vi hiện tại (trả rỗng) không gây lỗi cho người dùng cuối, chỉ sai *đúng cách phản hồi* so với spec. Có muốn làm luôn hay bỏ qua (giữ nguyên, chấp nhận lệch nhẹ)?

---

## 6. UC05.1 — Coupon không hợp lệ trả 200 thay vì 400

### Hiện trạng
`POST /coupons/validate` khi mã không hợp lệ trả **HTTP 200** kèm body `{"valid": false, "message": "..."}`.

### Theo spec UC05.1
> "Mã không tồn tại, chưa đến ngày áp dụng, đã hết hạn hoặc đã hết lượt sử dụng: trả về HTTP 400 Bad Request kèm thông báo lý do cụ thể."

### Đây là design trade-off, không phải bug đơn thuần
- **Giữ nguyên 200 + `valid:false`** (khuyến nghị): Đây là pattern phổ biến và tốt hơn cho validate-endpoint — frontend hiện tại (nếu đang code theo response này) show message inline dưới ô nhập mã, không bị văng lỗi toàn trang. Đổi sang 400 có thể phá luồng hiển thị hiện tại ở FE nếu FE đang bắt theo `response.ok`.
- **Đổi sang 400** đúng với tài liệu spec, nhưng cần sửa cả phần FE xử lý response (check xem FE catch lỗi 400 thế nào trước khi đổi).

### Điểm cần quyết định
- [ 1] **Chọn 1 trong 2**: (a) Giữ 200+valid:false, chỉ cập nhật lại tài liệu use case cho khớp thực tế, hay (b) đổi về 400 đúng spec gốc (cần kiểm tra ảnh hưởng FE trước khi đổi)?

---

## Tổng hợp việc cần bạn xác nhận trước khi code

1. UC02.2 — đồng ý thêm Better Auth database hook chặn login cho user đã khóa? (áp dụng cả email/password và Google OAuth)
2. UC09.1 — chỉ chặn xóa category khi còn sản phẩm **active** (không tính category con)?
3. UC08.1 — cho phép review ở cả `DELIVERED` **và** `COMPLETED`, hay chỉ `DELIVERED` đúng câu chữ?
4. UC12.1 — fix thẳng, không cần hỏi gì thêm (đồng ý triển khai).
5. UC01.2 — có cần làm không, hay bỏ qua vì mức độ ảnh hưởng thấp?
6. UC05.1 — giữ 200+valid:false hay đổi 400? (cần biết FE đang xử lý response này ra sao trước khi quyết).

Bạn duyệt từng mục (hoặc gộp) rồi tôi implement theo đúng quyết định đó.
