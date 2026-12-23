# Design Document

## Overview

Tài liệu này thiết kế các thay đổi kỹ thuật cần thiết để đáp ứng 8 nhóm yêu cầu trong `requirements.md`. Thiết kế dựa trên hiện trạng thực tế đã khảo sát trong hệ thống:

- `env.validation.ts` (Zod) đã validate biến môi trường ở mọi lần khởi động, nhưng chưa phân biệt bắt buộc khác nhau giữa development và production.
- `setup-app.ts` đã có CORS allowlist động, nhưng chưa có test xác nhận hành vi đúng cho mọi giá trị Origin.
- `.github/workflows/deploy.yml` build và deploy thẳng trên mỗi push vào `main`, **không chạy bất kỳ bước test nào** trước khi deploy — xác nhận Requirement 5 hiện chưa được đáp ứng.
- `ProductService` hiện không kiểm tra `categoryId` tồn tại trước khi lưu (lỗi lệch category toàn bộ sản phẩm đã gặp phải trong phiên làm việc trước là hệ quả trực tiếp của việc thiếu kiểm tra này).
- `ProductImageService.uploadAndCreate` không có cơ chế chống trùng khi client thử lại sau lỗi tạm thời (đã quan sát thực tế: 3/28 lần upload để lại bản ghi `is_primary=true` trùng lặp).
- Không có endpoint health check nào tồn tại.
- `EmailService` gọi trực tiếp trong luồng nghiệp vụ mà không có lớp cô lập lỗi thống nhất.

### Key Decisions

1. **Phân tách yêu cầu theo khả năng kiểm thử tự động vs. quy trình/vận hành.** Nhiều acceptance criteria (quản lý secret ở cấp hạ tầng, lựa chọn nhà cung cấp email, tài liệu Use Case) không phải là hành vi của mã nguồn nên được giải quyết bằng checklist/tài liệu/CI config thay vì unit test.
2. **Thêm một `ProductionGuard` tập trung cho validate env theo môi trường**, thay vì rải điều kiện `NODE_ENV === 'production'` khắp nơi.
3. **Dùng một hàm bọc `sendEmailSafely` duy nhất** cho mọi điểm gọi `EmailService`, để đảm bảo bất biến "lỗi gửi mail không làm hỏng giao dịch nghiệp vụ" được áp dụng nhất quán thay vì từng nơi tự try/catch khác nhau.
4. **Idempotency cho upload ảnh dựa trên client-side idempotency key**, không dựa vào việc dò tìm bản ghi trùng sau khi đã xảy ra (cách dò-và-xóa sau là chữa cháy, không ngăn được gốc rễ).
5. **Health check là một endpoint tổng hợp duy nhất** (`GET /api/v1/health`) kiểm tra cả 3 phụ thuộc trong cùng một request, trả về mã trạng thái tổng hợp, thay vì 3 endpoint rời rạc.

## Architecture

```mermaid
flowchart TB
    subgraph CI["Pipeline CI/CD"]
        PR[Push lên nhánh deploy] --> Test[Chạy Kiểm thử tự động]
        Test -->|pass| Build[Build & Deploy]
        Test -->|fail| Block[Chặn triển khai]
    end

    subgraph App["Backend NestJS"]
        Boot[Khởi động ứng dụng] --> EnvCheck[ProductionGuard: validate Secret theo môi trường]
        EnvCheck -->|thiếu secret bắt buộc| Halt[Dừng khởi động + log lỗi]
        EnvCheck -->|ok| Running[Ứng dụng chạy]

        Running --> Health[GET /health]
        Health --> PG[(PostgreSQL)]
        Health --> Redis[(Redis)]
        Health --> Storage[(Supabase Storage)]

        Running --> ProductSvc[ProductService]
        ProductSvc --> CategoryCheck{categoryId tồn tại &\nchưa xóa mềm?}
        CategoryCheck -->|không| Reject[HTTP 400]
        CategoryCheck -->|có| Save[Lưu sản phẩm]

        Running --> ImageSvc[ProductImageService]
        ImageSvc --> IdemCheck{idempotencyKey đã\nxử lý thành công?}
        IdemCheck -->|đã có| ReturnExisting[Trả bản ghi đã tạo]
        IdemCheck -->|chưa| UploadNew[Upload + tạo bản ghi mới]

        Running --> EmailWrap[sendEmailSafely]
        EmailWrap -->|thành công| LogOk[Log info]
        EmailWrap -->|lỗi| LogErr[Log lỗi, KHÔNG throw]
    end
```

## Components and Interfaces

### 1. `ProductionConfigGuard` (Requirement 1)

- Vị trí: `src/config/production-config.guard.ts`, gọi trong `main.ts` trước `app.listen`.
- Input: `ConfigService`, danh sách tên biến bắt buộc khi `NODE_ENV=production` (`BETTER_AUTH_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_USER`, `SMTP_PASS`, `PAYOS_CHECKSUM_KEY`, `DB_PASSWORD`).
- Hành vi: nếu `NODE_ENV=production` và bất kỳ biến nào rỗng/undefined, ném lỗi và dừng bootstrap trước khi mở cổng lắng nghe (không để `app.listen` chạy).
- Không thay thế `env.validation.ts` hiện có — bổ sung lớp kiểm tra "bắt buộc hơn" chỉ áp dụng cho production, giữ nguyên các default đã có cho development.

### 2. `EmailDeliveryWrapper.sendEmailSafely` (Requirement 2)

- Vị trí: bọc quanh `EmailService` hiện có (`src/app/email/email.service.ts`), export một hàm `sendEmailSafely(fn: () => Promise<void>, context: Record<string, unknown>)`.
- Mọi điểm gọi gửi email trong nghiệp vụ (xác thực email, đặt lại mật khẩu, xác nhận đơn hàng, hóa đơn thanh toán) chuyển sang gọi qua wrapper này thay vì gọi `EmailService` trực tiếp.
- Hành vi: luôn `await` lệnh gửi bên trong `try`; nếu lỗi, log với `context` (orderId, userId, loại email) ở mức `error`, và **return bình thường** (không `throw` lại) để luồng gọi phía trên không bị gián đoạn.
- Cấu hình lint rule (ESLint custom rule hoặc code review checklist) cấm gọi `emailService.send*` trực tiếp ngoài wrapper này.

### 3. Idempotent upload ảnh (Requirement 3)

- Thêm cột `idempotency_key` (nullable, unique index) vào bảng `product_images`.
- `ProductImageController.uploadAndCreate` nhận thêm header tùy chọn `Idempotency-Key` (client tự sinh UUID cho mỗi lần người dùng bấm nút tải lên).
- `ProductImageService.createProductImageFromUpload`: nếu `idempotency_key` đã tồn tại cho cùng `productId`, trả về bản ghi đã có thay vì tạo bản ghi mới — không phụ thuộc vào việc "dò lỗi rồi xóa" như cách khắc phục thủ công đã làm trước đó.
- Nếu client không gửi `Idempotency-Key` (tương thích ngược), hành vi giữ nguyên như hiện tại.

### 4. Validate `categoryId` (Requirement 4)

- `ProductService.create` / `ProductService.update`: trước khi lưu, query `categoryRepository.findOne({ where: { id: dto.categoryId, deletedAt: IsNull() } })`; nếu không thấy, `apiBadRequest('errors.product.invalidCategory')`.
- Thêm script vận hành `scripts/check-relational-integrity.ts` (chạy qua `ts-node`, không phải HTTP endpoint vì đây là tác vụ vận hành nội bộ): quét `products.category_id` không khớp `categories.id` còn hoạt động, in báo cáo JSON ra stdout. Dùng trước mỗi lần deploy theo quy trình thủ công hoặc gọi từ CI.

### 5. `GET /api/v1/health` (Requirement 8)

- Controller mới `HealthController` trong `src/app/health/`.
- Kiểm tra song song (`Promise.allSettled`): `dataSource.query('SELECT 1')`, `redisService.getClient().ping()`, `supabaseService.getClient().storage.listBuckets()`.
- Trả `{ status: 'ok' | 'degraded', dependencies: { postgres, redis, storage } }`; HTTP 200 khi `ok`, HTTP 503 khi `degraded` (bất kỳ phụ thuộc nào lỗi).
- Không yêu cầu xác thực (public), không trả chi tiết lỗi nội bộ (tránh rò rỉ thông tin hạ tầng).

### 6. CORS allowlist (Requirement 7) — không đổi logic, chỉ thêm test

`setup-app.ts` đã có logic đúng (callback kiểm tra `allowlist.includes(requestOrigin)`), chỉ cần viết test xác nhận, không cần thiết kế lại.

### 7. Pipeline CI/CD gating (Requirement 5)

- Sửa `.github/workflows/deploy.yml`: thêm job `test` chạy trước job `deploy` hiện có, với `needs: [test]` trên job `deploy`.
- Job `test` chạy: `npm ci`, `npm run build`, `npm test`, `npm run test:e2e`.

## Data Models

### `product_images` — thêm cột

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `idempotency_key` | `text`, nullable, unique index | Do client sinh; `NULL` cho các bản ghi cũ hoặc client không gửi header |

### Báo cáo toàn vẹn quan hệ (không lưu DB, chỉ output runtime)

```json
{
  "checkedAt": "ISO timestamp",
  "invalidCategoryReferences": [
    { "productId": 1, "categoryId": 99, "reason": "category_not_found_or_deleted" }
  ]
}
```

## Error Handling

- Thiếu secret bắt buộc ở production: throw tại bootstrap, tiến trình thoát với exit code khác 0 trước khi mở cổng — không để ứng dụng chạy ở trạng thái cấu hình sai.
- `categoryId` không hợp lệ: `apiBadRequest` (HTTP 400) với i18n key `errors.product.invalidCategory`, nhất quán với cách xử lý lỗi đã dùng cho `errors.category.hasActiveProducts` trong các sửa đổi trước.
- Lỗi gửi email: không bao giờ propagate lên controller; luôn log ở mức `error` kèm correlation id của request gốc (đã có middleware `CorrelationIdMiddleware`).
- Health check lỗi một phần: không throw 500 — trả 503 có cấu trúc, để công cụ giám sát phân biệt được "ứng dụng chết" (không phản hồi) với "ứng dụng chạy nhưng phụ thuộc suy giảm" (phản hồi 503 có nội dung).

## Testing Strategy

| Requirement | Chiến lược kiểm thử | Lý do |
|---|---|---|
| 1.1 (không commit secret) | Quét secret trong CI (vd: `gitleaks` hoặc tương đương) | Không phải hành vi runtime |
| 1.2, 1.3 | Example test (unit test `ProductionConfigGuard`) | Hành vi cố định theo từng biến thiếu |
| 2.1, 2.2 | Review cấu hình thủ công / checklist vận hành | Lựa chọn nhà cung cấp, không phải logic |
| 2.3 | Example test | Hành vi log cố định |
| 2.4 | **Property-based test** | Bất biến áp dụng trên nhiều điểm gọi và nhiều kiểu lỗi |
| 3.1 | Checklist cấu hình hạ tầng | Cấu hình vendor |
| 3.2 | Example test (integration) | Sự kiện cố định, một lần |
| 3.3 | **Property-based test** | Bất biến trên chuỗi retry bất kỳ |
| 4.1, 4.2 | **Property-based test** | Bất biến chấp nhận/từ chối trên toàn miền giá trị categoryId |
| 4.3 | **Property-based test** | Tương đương mô hình tham chiếu trên fixture bất kỳ |
| 5.1 | Kiểm tra coverage report | Meta-yêu cầu về bộ test |
| 5.2, 5.3 | Example test (CI config, vd `act` hoặc kiểm thử workflow thủ công) | Hành vi pipeline cố định |
| 6.1, 6.2, 6.3 | Review tài liệu | Không phải hành vi thực thi |
| 7.1 | **Property-based test** | Bất biến chấp nhận/từ chối trên toàn miền giá trị Origin |
| 7.2 | Audit tĩnh cấu hình route/guard | Kiểm tra đầy đủ cấu hình, không phải input biến thiên |
| 7.3 | **Property-based test** | Bất biến trên nhiều hình dạng payload chứa dữ liệu nhạy cảm |
| 8.1 | Example test | Trường hợp cơ sở (tất cả phụ thuộc khỏe) |
| 8.2 | **Property-based test** | Bất biến metamorphic trên mọi tổ hợp phụ thuộc lỗi |
| 8.3 | Review tài liệu | Không phải hành vi thực thi |

**Thư viện**: `fast-check` (TypeScript/JavaScript), tích hợp với Jest đã có sẵn trong dự án. Mỗi property chạy tối thiểu 100 lần lặp (`fc.assert(fc.property(...), { numRuns: 100 })`).

## Correctness Properties

### Property 1: Lỗi gửi email không làm hỏng giao dịch nghiệp vụ
Với mọi điểm gọi gửi email trong nghiệp vụ (xác thực email, đặt lại mật khẩu, xác nhận đơn hàng, hóa đơn thanh toán) và với mọi kiểu lỗi mà Dịch vụ gửi email có thể trả về, thao tác nghiệp vụ bao quanh lệnh gửi email đó luôn hoàn tất thành công và không ném lỗi ra ngoài `sendEmailSafely`.
**Validates: Requirements 2.4**

### Property 2: Không phát sinh ảnh đại diện trùng lặp sau chuỗi thử lại bất kỳ
Với mọi sản phẩm và với mọi chuỗi các lần gọi tải ảnh lên (bao gồm các lần thất bại tạm thời xen kẽ với các lần thử lại thành công, có hoặc không có `Idempotency-Key`), sau khi chuỗi thao tác kết thúc, số bản ghi `product_images` có `isPrimary = true` cho sản phẩm đó không vượt quá 1.
**Validates: Requirements 3.3**

### Property 3: Chấp nhận `categoryId` khi và chỉ khi danh mục tồn tại và chưa xóa mềm
Với mọi giá trị `categoryId` được gửi trong yêu cầu tạo hoặc cập nhật sản phẩm (hợp lệ, không tồn tại, đã xóa mềm, số âm, số không, vượt giới hạn kiểu dữ liệu), yêu cầu được chấp nhận khi và chỉ khi tồn tại một danh mục có `id` bằng giá trị đó và `deletedAt IS NULL`.
**Validates: Requirements 4.1, 4.2**

### Property 4: Báo cáo toàn vẹn quan hệ tương đương mô hình tham chiếu
Với mọi trạng thái dữ liệu `products`/`categories` được sinh ngẫu nhiên (kết hợp danh mục tồn tại, đã xóa mềm, không tồn tại), tập hợp sản phẩm mà script `check-relational-integrity` báo cáo là có `categoryId` không hợp lệ bằng chính xác tập hợp được tính trực tiếp bằng truy vấn tham chiếu trên cùng dữ liệu đó — không thiếu, không thừa.
**Validates: Requirements 4.3**

### Property 5: Chấp nhận CORS khi và chỉ khi Origin nằm trong allowlist cấu hình
Với mọi chuỗi giá trị header `Origin` (khớp chính xác domain trong allowlist, subdomain gần giống, sai scheme/port, giá trị rỗng, giá trị không phải URL hợp lệ) khi `NODE_ENV=production`, request được cho phép khi và chỉ khi giá trị đó xuất hiện nguyên văn trong danh sách allowlist đã cấu hình.
**Validates: Requirements 7.1**

### Property 6: Không rò rỉ dữ liệu nhạy cảm vào log
Với mọi payload yêu cầu chứa giá trị dạng bí mật được cài cắm (mật khẩu, token phiên, API key) ở bất kỳ vị trí nào trong body/header, không có dòng log nào do Hệ thống phát ra trong quá trình xử lý yêu cầu đó chứa nguyên văn giá trị đã cài cắm.
**Validates: Requirements 7.3**

### Property 7: Trạng thái health phản ánh đúng mọi tổ hợp phụ thuộc lỗi
Với mọi tổ hợp con khác rỗng của {PostgreSQL, Redis, Dịch vụ lưu trữ ảnh} ở trạng thái lỗi, endpoint `/api/v1/health` trả về trạng thái tổng hợp khác `ok` (HTTP khác 200) — không có tổ hợp lỗi nào khiến hệ thống báo cáo sai thành khỏe mạnh.
**Validates: Requirements 8.2**
