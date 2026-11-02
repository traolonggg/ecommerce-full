# 🗺️ ECOMMERCE — ROADMAP CÁC PHẦN CÒN THIẾU

> **Ngày tạo:** 28/10/2026  
> **Trạng thái dự án:** Core đã hoàn chỉnh. Các tính năng dưới đây là phần bổ sung để hoàn thiện hơn.

---

## 📋 Tổng quan công việc còn lại

| # | Tính năng | Độ ưu tiên | Ước lượng | Trạng thái |
|---|---|---|---|---|
| 0 | [Gộp Landing Page vào Frontend](#0-gộp-landing-page-vào-frontend) | 🔴 Cao | 1 ngày | ✅ Hoàn thành |
| 1 | [Review / Rating sản phẩm](#1-review--rating-sản-phẩm) | 🔴 Cao | 2–3 ngày | ✅ Hoàn thành |
| 2 | [Admin Panel UI](#2-admin-panel-ui) | 🔴 Cao | 5–7 ngày | ✅ Hoàn thành |
| 3 | [Wishlist / Yêu thích](#3-wishlist--yêu-thích) | 🟡 Trung bình | 1–2 ngày | ✅ Hoàn thành |
| 4 | [Real-time Notifications](#4-real-time-notifications-websocket) | 🟡 Trung bình | 2–3 ngày | ⬜ Chưa làm |
| 5 | [Shipping / Vận chuyển](#5-shipping--vận-chuyển) | 🟡 Trung bình | 2–3 ngày | ⬜ Chưa làm |
| 6 | [Tối ưu & Hoàn thiện](#6-tối-ưu--hoàn-thiện) | 🟢 Thấp | 1–2 ngày | ⬜ Chưa làm |

---

## 0. Gộp Landing Page vào Frontend

> ✅ **Hoàn thành:** `ecommerce-landing-page-course` đã được gộp vào `ecommerce-frontend-course`. Thư mục landing cũ đã xoá.

### Cấu trúc sau khi gộp

```
ecommerce-frontend-course/
├── src/
│   ├── app/
│   │   ├── page.tsx                 — Trang chủ marketing (landing, trước đây redirect /product/catalog)
│   │   ├── admin/                   — Admin panel
│   │   ├── auth/                    — Đăng nhập / đăng ký (dùng chung)
│   │   ├── product/                 — Catalog, detail, account, cart, payment, wishlist
│   │   └── api/                     — Better Auth + proxy tới NestJS
│   ├── components/
│   │   ├── landing/                 — 15 component landing (header, hero, footer, ...)
│   │   ├── account/                 — Account page đầy đủ (profile, address, orders, wishlist)
│   │   ├── admin/, auth/, cart/, header/, payment/, product/, order-status/
│   │   └── ui/                      — shadcn/ui + comet-card
│   ├── hooks/                       — gồm use-current-user, use-mobile
│   ├── lib/
│   │   ├── api.ts                   — Landing data fetchers (featured, landing, categories, coupons)
│   │   ├── auth-client.ts           — Better Auth client + authFetchJson
│   │   ├── shop-url.ts              — Helper URL shop
│   │   ├── mock-coupons.ts          — Fallback coupon data
│   │   └── api/, auth/, cache/, locale/, product/
│   └── types/                       — api.types, profile, auth.types
├── messages/                        — i18n đã merge (vi, en, ja, ko)
└── public/                          — ảnh landing, model 3D macbook.glb, icon
```

### Thay đổi hành vi cần biết

- **`/`** giờ là **trang chủ landing** (trước đây redirect sang `/product/catalog`).
- **`/account`** của landing đã bỏ; dùng **`/product/account`** của frontend (đầy đủ hơn, có wishlist).
- Link trong header landing đã trỏ về `/product/account`.

### Dependency thêm vào

| Package | Dùng cho |
|---|---|
| `framer-motion` | Animation: hero, category, product grid, coupon, promo, popular |
| `three`, `@react-three/fiber`, `@react-three/drei` | Model 3D MacBook ở hero (lazy-loaded) |
| `@types/three` (dev) | Type cho three |

### Cấu hình đã cập nhật

- `next.config.ts`: thêm `better-auth`, `three` vào `serverExternalPackages`.
- `src/lib/api.ts`: sửa import `@/lib/api-url` → `@/lib/api/api-url`.
- `src/lib/utils.ts`: thêm `formatPriceVND`.
- i18n messages: deep-merge từ landing, frontend thắng khi trùng key.
- Xoá `export const revalidate = 60` ở trang chủ (không tương thích `cacheComponents: true`).

### Đã kiểm chứng

- `npx tsc --noEmit` → exit 0, không lỗi.
- `npm run build` → thành công.

---

## 1. Review / Rating Sản Phẩm

> ✅ **Entity đã có sẵn:** `review.entity.ts` trong `ecommerce-backend-course/src/app/product/entities/`  
> ❌ **Chưa có:** Service, Controller, Frontend UI

### 1.1 Backend — Việc cần làm

- [x] Tạo `review.service.ts` trong `src/app/product/`
- [x] Tạo `review.controller.ts` trong `src/app/product/`
- [x] Tạo DTO files trong `src/app/product/dto/`:
  - [x] `create-review.dto.ts`
  - [x] `update-review.dto.ts`
  - [x] `query-review.dto.ts`
- [x] Đăng ký ReviewService và ReviewController trong `product.module.ts`
- [x] Thêm seed data review mẫu vào `seed.sql`

**Các API cần tạo:**
```
POST   /products/:id/reviews                         — Tạo review (yêu cầu đăng nhập + đã mua)
GET    /products/:id/reviews                         — Lấy danh sách review (public)
PATCH  /products/:productId/reviews/:reviewId        — Cập nhật review (chủ sở hữu)
DELETE /products/:productId/reviews/:reviewId        — Xoá review (chủ sở hữu / admin)
```

**Logic nghiệp vụ cần implement:**
- Kiểm tra user đã mua sản phẩm mới cho phép review
- Mỗi user chỉ được review 1 lần / sản phẩm
- Tính toán average rating tự động (SQL computed hoặc cache Redis)
- Phân trang (pagination)

### 1.2 Frontend — Việc cần làm

- [x] Tạo `src/services/review.services.ts`
- [x] Tạo component `src/components/product/detail/review-section.tsx`:
  - Star rating display (tổng hợp)
  - Danh sách review với pagination
  - Form viết review (nếu đã đăng nhập & đã mua)
  - Rating distribution chart (1⭐ đến 5⭐)
- [x] Tích hợp vào trang `/product/[id]` — thêm section review phía dưới detail

---

## 2. Admin Panel UI

> ✅ **Backend đã có:** `dashboard.controller.ts`, `dashboard.service.ts` (thống kê doanh thu, đơn hàng)  
> ❌ **Chưa có:** Toàn bộ UI Admin Panel

### 2.1 Lựa chọn kiến trúc

**Phương án A (Khuyến nghị):** Tạo sub-folder `admin` trong frontend hiện tại
```
ecommerce-frontend-course/src/app/admin/
```

**Phương án B:** Tạo project Next.js mới `ecommerce-admin-course/`

### 2.2 Pages cần tạo (nếu chọn Phương án A)

```
src/app/admin/
├── layout.tsx                    — Layout admin (sidebar + header)
├── page.tsx                      — Redirect → /admin/dashboard
├── dashboard/
│   └── page.tsx                  — Thống kê tổng quan
├── products/
│   ├── page.tsx                  — Danh sách sản phẩm
│   ├── new/page.tsx              — Thêm sản phẩm mới
│   └── [id]/
│       └── page.tsx              — Chỉnh sửa sản phẩm
├── categories/
│   └── page.tsx                  — Quản lý danh mục
├── orders/
│   ├── page.tsx                  — Danh sách đơn hàng
│   └── [id]/page.tsx             — Chi tiết đơn hàng
├── users/
│   └── page.tsx                  — Danh sách người dùng
├── coupons/
│   ├── page.tsx                  — Danh sách mã giảm giá
│   └── new/page.tsx              — Tạo coupon mới
└── reviews/
    └── page.tsx                  — Quản lý review (duyệt/xoá)
```

### 2.3 Components cần tạo

```
src/components/admin/
├── admin-sidebar.tsx             — Sidebar navigation
├── admin-header.tsx              — Top bar admin
├── dashboard/
│   ├── revenue-chart.tsx         — Biểu đồ doanh thu (line chart)
│   ├── order-stats-card.tsx      — Cards thống kê
│   └── top-products-table.tsx    — Top sản phẩm bán chạy
├── products/
│   ├── product-table.tsx         — DataTable sản phẩm
│   ├── product-form.tsx          — Form thêm/sửa sản phẩm
│   └── product-image-upload.tsx  — Upload ảnh sản phẩm
├── orders/
│   ├── order-table.tsx           — DataTable đơn hàng
│   └── order-status-select.tsx   — Dropdown cập nhật trạng thái
└── shared/
    ├── data-table.tsx            — Generic DataTable component
    └── confirm-dialog.tsx        — Dialog xác nhận xoá
```

### 2.4 Bảo vệ route admin

- [x] Thêm middleware kiểm tra `role === 'admin'` trong `src/proxy.ts` / layout
- [x] Redirect về `/auth/signin` nếu chưa đăng nhập
- [x] Redirect về `/` nếu đã đăng nhập nhưng không phải admin

### 2.5 Backend — Bổ sung API nếu thiếu

- [x] `GET /dashboard/revenue-chart?period=7d|30d|90d` — Dữ liệu biểu đồ theo thời gian
- [x] `GET /users?page=&limit=&search=` — Lấy danh sách users (admin only)
- [x] `PATCH /users/:id/role` — Cập nhật role user
- [x] `PATCH /orders/:id/status` — Cập nhật trạng thái đơn hàng
- [x] Kiểm tra lại `coupon.controller.ts` — đảm bảo CRUD đầy đủ

---

## 3. Wishlist / Yêu thích

> ✅ **Đã hoàn thành:** Cả backend lẫn frontend

### 3.1 Backend — Việc cần làm

- [x] Tạo thư mục `src/app/wishlist/`
- [x] Tạo entity `wishlist.entity.ts` (columns: id, userId, productId, createdAt)
- [x] Tạo `wishlist.service.ts`
- [x] Tạo `wishlist.controller.ts`
- [x] Tạo `wishlist.module.ts`
- [x] Đăng ký trong `app.module.ts`
- [x] Thêm migration / cập nhật schema SQL

**Các API cần tạo:**
```
GET    /wishlist              — Lấy wishlist của user hiện tại
POST   /wishlist/:productId  — Thêm sản phẩm vào wishlist
DELETE /wishlist/:productId  — Xoá sản phẩm khỏi wishlist
```

### 3.2 Frontend — Việc cần làm

- [x] Tạo `src/services/wishlist.services.ts`
- [x] Tạo hook `src/hooks/use-wishlist.ts`
- [x] Thêm nút trái tim (❤️) vào product card trong catalog
- [x] Thêm nút trái tim vào trang detail sản phẩm
- [x] Tạo trang `/product/wishlist/page.tsx` — danh sách sản phẩm yêu thích
- [x] Thêm tab "Yêu thích" vào trang `/product/account`

---

## 4. Real-time Notifications (WebSocket)

> ✅ **Đã cài:** `@nestjs/platform-socket.io` trong backend `package.json`  
> ❌ **Chưa implement:** Gateway, frontend connection

### 4.1 Backend — Việc cần làm

- [ ] Tạo `src/app/notification/notification.gateway.ts` (WebSocket Gateway)
- [ ] Tạo `src/app/notification/notification.service.ts`
- [ ] Tạo `src/app/notification/notification.module.ts`
- [ ] Tạo entity `notification.entity.ts` (columns: id, userId, type, title, message, isRead, metadata json, createdAt)
- [ ] Đăng ký module trong `app.module.ts`
- [ ] Tích hợp gửi notification vào `order.service.ts` khi trạng thái đơn thay đổi
- [ ] Tích hợp vào `payment.service.ts` khi thanh toán thành công/thất bại

**Sự kiện WebSocket:**
```
Server → Client:
  notification:new       — Thông báo mới
  order:status-changed   — Trạng thái đơn thay đổi

Client → Server:
  notifications:read     — Đánh dấu đã đọc
```

**REST API cần thêm:**
```
GET   /notifications           — Lấy danh sách thông báo
PATCH /notifications/read-all  — Đánh dấu tất cả đã đọc
PATCH /notifications/:id/read  — Đánh dấu 1 thông báo đã đọc
```

### 4.2 Frontend — Việc cần làm

- [ ] Cài thêm package: `npm install socket.io-client`
- [ ] Tạo `src/lib/socket.ts` — khởi tạo socket client
- [ ] Tạo hook `src/hooks/use-notifications.ts`
- [ ] Tạo component `src/components/header/notification-bell.tsx`:
  - Icon chuông với badge số lượng chưa đọc
  - Dropdown hiển thị danh sách thông báo gần nhất
  - Đánh dấu đã đọc khi click
- [ ] Thêm vào Header component
- [ ] Tạo `src/services/notification.services.ts`

---

## 5. Shipping / Vận Chuyển

> ❌ **Chưa có:** Không có module shipping

### 5.1 Backend — Việc cần làm

- [ ] Tạo thư mục `src/app/shipping/`
- [ ] Tạo entities:
  - `shipping-address.entity.ts` — địa chỉ giao hàng
  - `shipping-rate.entity.ts` — bảng phí vận chuyển
- [ ] Tạo `shipping.service.ts`:
  - Tính phí vận chuyển dựa trên khoảng cách / trọng lượng / giá trị đơn
  - (Tuỳ chọn) Tích hợp GHN (Giao Hàng Nhanh) hoặc GHTK API
- [ ] Tạo `shipping.controller.ts`
- [ ] Tạo `shipping.module.ts`
- [ ] Cập nhật `order.entity.ts` — thêm field `shippingFee`, `shippingAddress`, `trackingCode`
- [ ] Cập nhật `order.service.ts` — tính phí ship khi tạo đơn

**Các API cần tạo:**
```
POST /shipping/calculate       — Tính phí vận chuyển
GET  /shipping/rates           — Lấy bảng phí (admin config)
POST /orders/:id/tracking      — Cập nhật mã tracking (admin)
```

### 5.2 Frontend — Việc cần làm

- [ ] Tạo `src/services/shipping.services.ts`
- [ ] Cập nhật trang Checkout (`/product/payment`):
  - Thêm form chọn địa chỉ giao hàng
  - Hiển thị phí vận chuyển được tính tự động
  - Chọn phương thức giao hàng
- [ ] Tạo component `src/components/payment/shipping-form.tsx`
- [ ] Cập nhật trang order detail — hiển thị mã tracking và trạng thái giao hàng

---

## 6. Tối Ưu & Hoàn Thiện

### 6.1 Backend

- [ ] **Unit Tests:** Bổ sung test cho `product.service`, `order.service`, `payment.service`
- [ ] **E2E Tests:** Thêm vào thư mục `test/`
- [ ] **Redis Cache:** Cache product catalog để giảm tải DB
- [ ] **Health Check:** Thêm endpoint `GET /health` để monitoring

### 6.2 Frontend

- [ ] **SEO:** Thêm `generateMetadata()` cho các trang product detail
- [ ] **Loading Skeletons:** Skeleton UI cho catalog, product detail
- [ ] **Error Boundaries:** Xử lý lỗi graceful
- [ ] **Mobile responsive:** Kiểm tra kỹ trên màn hình nhỏ
- [ ] **Image Optimization:** Đảm bảo dùng `next/image` cho tất cả ảnh

### 6.3 DevOps

- [ ] **Monitoring:** Thêm Prometheus + Grafana vào `ecommerce-devops-main/docker-compose.yml`
- [ ] **Backup:** Script backup PostgreSQL tự động
- [ ] **SSL/HTTPS:** Nginx + Let's Encrypt cho production

---

## 🏁 Thứ tự thực hiện đề xuất

```
Tuần 1:
  ✅ 1. Review/Rating  (entity đã có, implement nhanh nhất)
  ✅ 2. Wishlist       (đơn giản, ít phụ thuộc)

Tuần 2:
  ✅ 3. Real-time Notifications  (cần trước Admin)
  ✅ 4. Admin Panel UI           (phần lớn nhất, ~5–7 ngày)

Tuần 3:
  ✅ 5. Shipping       (phức tạp, cân nhắc tích hợp GHN/GHTK)
  ✅ 6. Tối ưu & Tests
```

---

> 💡 **Ghi chú:** Cập nhật trạng thái từng mục khi thực hiện:  
> `⬜ Chưa làm` → `🔄 Đang làm` → `✅ Hoàn thành`
