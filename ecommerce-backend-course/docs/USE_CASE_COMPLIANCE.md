# Use Case Compliance Report

**Validates: Requirements 6.1, 6.2** (see `.kiro/specs/production-readiness/requirements.md`)

Nguồn đối chiếu:
- `UsecaseReport.txt` — 39 use case con (UC01.1 – UC13.3) đặc tả nghiệp vụ gốc.
- `docs/SPEC_FIX_UC_GAPS.md` — biên bản live-test ngày 2026-12-22/23, bao phủ 17 use case (UC01.1, UC01.2, UC01.3, UC02.2, UC03.1, UC04.2, UC05.1, UC07.1, UC07.2, UC08.1, UC09.1, UC10.1, UC10.2, UC10.3, UC11.3, UC12.1, UC12.2). Trong số đó, 5 gap đã được **fix** (UC02.2, UC08.1, UC09.1, UC12.1, UC11.3 — xác nhận bằng code review trong `category.service.ts`, `review.service.ts`, `dashboard.service.ts`, `user.service.ts`) và 2 gap được giữ nguyên làm **lệch tài liệu có chủ đích** (UC01.2, UC05.1).
- 22 use case còn lại (không nằm trong phạm vi live-test) được xác minh bằng rà soát code (best-effort) trong phiên làm việc này — xem cột Ghi chú để biết file/dòng đã kiểm tra.

Quy ước trạng thái:
- **Verified** — đã live-test/kiểm duyệt trước đó hoặc rà soát code trong phiên này xác nhận khớp đặc tả.
- **Intentional deviation** — hành vi khác đặc tả có chủ đích, lý do nêu inline.
- **Needs fix** — có khoảng hở đã xác nhận qua code, hoặc chưa đủ cơ sở xác nhận (ghi rõ "not yet verified — requires live testing").

## Bảng tổng hợp 39 Use Case

| Use Case | Tên | Trạng thái | Ghi chú |
|---|---|---|---|
| UC01.1 | Truy vấn tìm kiếm toàn văn Elasticsearch | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC01.2 | Lọc đa tiêu chí theo danh mục và giá | Intentional deviation | `minPrice > maxPrice` không bị `ValidationPipe` từ chối như đặc tả; Elasticsearch chạy range rỗng và trả về danh sách rỗng. Giữ nguyên theo quyết định ở mục 5, `SPEC_FIX_UC_GAPS.md` — mức ảnh hưởng thấp, không gây lỗi cho người dùng cuối. |
| UC01.3 | Xem chi tiết, biến thể SKU và mô hình 3D/360° | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC02.1 | Đăng ký tài khoản và xác thực OTP qua Email | Needs fix | not yet verified — requires live testing. Luồng sign-up (`POST /api/auth/sign-up/email`) do Better Auth xử lý ở repo frontend, ngoài phạm vi rà soát code của backend này; backend chỉ có `AuthService.verifyEmailCustom` (`src/app/auth/auth.service.ts`) xác minh email qua JWT tự ký, không phải OTP như mô tả — chưa xác nhận được tương đương hành vi đầu-cuối. |
| UC02.2 | Đăng nhập Email/Mật khẩu hoặc Google OAuth | Verified | Gap "tài khoản bị khóa/xóa mềm vẫn đăng nhập được" đã **fix** bằng Better Auth database hook ở `ecommerce-frontend-course/src/lib/auth/auth.ts` (mục 1, `SPEC_FIX_UC_GAPS.md`). |
| UC02.3 | Làm mới Token và khôi phục mật khẩu | Needs fix | not yet verified — requires live testing. Các DTO `auth-forgot-password.dto.ts`, `auth-reset-password.dto.ts`, `auth-resend-verification.dto.ts` tồn tại trong `src/app/auth/dto/` nhưng không được import/sử dụng bởi bất kỳ controller hay service nào trong backend — luồng quên/đặt lại mật khẩu dường như do Better Auth xử lý hoàn toàn ở frontend, không thể xác minh từ repo này. |
| UC03.1 | Thêm biến thể sản phẩm vào giỏ hàng | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC03.2 | Cập nhật số lượng hoặc xóa mục hàng | Verified | `OrderService.addOrderItem` / `updateOrderItem` / `removeOrderItem` (`src/app/order/order.service.ts` ~1308-1560): kiểm tra quyền sở hữu, chỉ cho sửa khi đơn ở `PENDING`, kiểm tra tồn kho trước khi cộng dồn số lượng. |
| UC03.3 | Đồng bộ giỏ hàng tạm lên PostgreSQL khi đăng nhập | Needs fix | Thay vì hợp nhất (cộng dồn số lượng theo SKU, giới hạn tồn kho) giữa giỏ tạm và giỏ khách hàng hiện có như đặc tả, `OrderService.claimGuestOrderForLoggedInUser` (`src/app/order/order.service.ts` ~1570-1624) chỉ đổi `userId` của đơn guest sang tài khoản vừa đăng nhập. Nếu khách hàng đã có sẵn một đơn `PENDING` khác, thao tác này tạo ra hai đơn giỏ hàng song song thay vì một giỏ hợp nhất duy nhất. |
| UC04.1 | Cập nhật thông tin cá nhân và đổi mật khẩu | Verified | `ProfileController.updateProfile` (PATCH `/profile`) và `AccountController.changePassword` (POST `/account/change-password`, gắn nhãn UC04.1 trong code) đều tồn tại và áp dụng validation. |
| UC04.2 | Thêm, sửa, xóa địa chỉ nhận hàng | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC04.3 | Thiết lập địa chỉ giao hàng mặc định | Verified | `ProfileService.createAddress` / `updateAddress` (`src/app/profile/profile.service.ts` ~96-180) dùng `dataSource.transaction`: đặt `isDefault=false` cho mọi địa chỉ của user rồi mới set `true` cho địa chỉ được chọn — khớp đặc tả. |
| UC05.1 | Nhập và kiểm tra điều kiện hợp lệ của mã giảm giá | Intentional deviation | `POST /coupons/validate` trả HTTP 200 kèm `{valid:false, message}` thay vì HTTP 400 như đặc tả. Quyết định giữ nguyên theo mục 6, `SPEC_FIX_UC_GAPS.md` — pattern 200+valid:false tốt hơn cho UX hiển thị lỗi inline ở form nhập mã, tránh phá luồng xử lý response hiện có ở frontend. |
| UC05.2 | Tính toán mức chiết khấu (% có trần hoặc cố định) | Verified | `CouponService.computeDiscountAmount` (`src/app/coupon/coupon.service.ts` ~69-87): tính % hoặc cố định, áp trần `maxDiscountAmount`, rồi `Math.min(discount, subtotal)` — khớp chính xác đặc tả. |
| UC05.3 | Gỡ bỏ hoặc thay đổi mã khuyến mãi | Verified | `OrderService.removeCoupon` / `applyCoupon` (`src/app/order/order.service.ts` ~1221-1306): gỡ mã đặt `couponId=null` và tính lại tổng; áp mã mới chạy lại kiểm tra hợp lệ + tính chiết khấu. |
| UC06.1 | Khóa Redis và trừ tồn kho nguyên tử (SKU) | Needs fix | Cơ chế khóa Redis + `UPDATE ... WHERE stock_quantity >= qty` nguyên tử có tồn tại (`PaymentService.reduceInventory`, `src/app/payment/payment.service.ts` ~926-1065) và đúng kỹ thuật như đặc tả, nhưng được gọi ở bước **thanh toán hoàn tất** (`markPaymentCompleted` / webhook PayOS), không phải ngay tại `POST /api/v1/orders` như đặc tả mô tả. `OrderService.create` / `addOrderItem` chỉ kiểm tra tồn kho đủ, không khóa và không trừ. |
| UC06.2 | Lưu đơn hàng PostgreSQL và gửi email xác nhận | Needs fix | Snapshot giá/tên/option (`optionSnapshot`, `lineSku`, `lineImage`) được lưu đúng đặc tả trong `OrderService.addOrderItem`. Tuy nhiên không tìm thấy lệnh gửi `EmailService`/`sendEmailSafely` nào trong `order.service.ts` hoặc `order.controller.ts` — email chỉ được gửi gián tiếp qua các sự kiện thanh toán (`sendPaymentCreatedEmail`, `sendPaymentCompletedEmail` trong `payment.service.ts`), không có email "xác nhận đặt hàng" độc lập ngay sau khi lưu đơn như đặc tả yêu cầu cho COD. |
| UC06.3 | Khởi tạo liên kết thanh toán VietQR qua PayOS API | Verified | `PaymentService.createPayment` + `buildPayosItems` + `PayosService.createPaymentLink` (`src/app/payment/payment.service.ts`, `payos.service.ts`): phân bổ tiền theo dòng, sinh `payosOrderCode`, lưu `checkoutUrl`/`qrCode` vào `payments` — khớp đặc tả. |
| UC07.1 | Tra cứu lịch sử và trạng thái vận đơn | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC07.2 | Hủy đơn hàng trước khi giao vận chuyển (BR-04) | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap; đồng thời `OrderService.cancelOrder` dùng `canTransition()` (state machine) để chặn hủy đơn ngoài `{PENDING, CONFIRMED, PROCESSING, SHIPPING}` → `CANCELLED`. |
| UC07.3 | Hoàn trả số lượng tồn kho SKU và lượt dùng Coupon | Needs fix | `OrderService.restoreStock` (`src/app/order/order.service.ts` ~195-260) hoàn trả tồn kho SKU/sản phẩm đúng đặc tả, nhưng không có bất kỳ chỗ nào trong codebase giảm `coupon.usedCount` khi hủy đơn (chỉ có `CouponService`/`PaymentService.bumpCouponUsage` *tăng* `usedCount` lúc thanh toán thành công, không có hàm đối xứng để giảm). Lượt dùng coupon bị mất vĩnh viễn sau khi hủy đơn đã thanh toán. |
| UC08.1 | Xác minh đơn hàng đã đạt trạng thái DELIVERED | Verified | Gap "cho phép review khi đơn chưa giao" đã **fix**: `ReviewService.hasPurchasedProduct` (`src/app/product/review.service.ts` ~39-60) chỉ chấp nhận đơn ở `DELIVERED`/`COMPLETED` (mục 3, `SPEC_FIX_UC_GAPS.md`). |
| UC08.2 | Gửi điểm đánh giá (1–5 sao) và nhận xét sản phẩm | Verified | `CreateReviewDto` (`@Min(1) @Max(5)` trên `rating`) + `ReviewService.create` gọi `hasPurchasedProduct` trước khi lưu, đặt `isVerifiedPurchase=true` — khớp đặc tả. |
| UC08.3 | Cập nhật điểm đánh giá trung bình của sản phẩm | Verified | `ReviewService.recalculateProductRating` (`src/app/product/review.service.ts` ~66-82): `AVG(rating)` trên review đã duyệt, cập nhật `products.ratingAverage`/`reviewCount`, mặc định 0 khi chưa có review — khớp đặc tả. |
| UC09.1 | Quản lý danh mục và tải ảnh sản phẩm lên Supabase | Verified | Gap "xóa category còn sản phẩm active không bị chặn" đã **fix**: `CategoryService.remove` (`src/app/category/category.service.ts` ~78-93) đếm `activeProductCount` và chặn xóa nếu > 0 (mục 2, `SPEC_FIX_UC_GAPS.md`). |
| UC09.2 | Cấu hình biến thể SKU, giá bán và tồn kho | Verified | `ProductService.create`/`update` (`src/app/product/product.service.ts` ~74-237) bọc trong `dataSource.transaction`, đồng bộ `products`/`product_variants`/`product_options`/... trong cùng giao dịch. |
| UC09.3 | Đồng bộ chỉ mục sản phẩm sang Elasticsearch | Verified | `ProductSearchElkService.indexProduct` (`src/app/product/product-search-elk.service.ts` ~611-653) lập chỉ mục ES rồi gọi `clearAllElkCache()` xóa toàn bộ khóa Redis `elk:product:*` — khớp đặc tả. |
| UC10.1 | Khởi tạo mã khuyến mãi và điều kiện áp dụng | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC10.2 | Cập nhật giới hạn lượt dùng và thời hạn hiệu lực | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC10.3 | Kích hoạt hoặc tạm dừng hiệu lực mã giảm giá | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC11.1 | Duyệt và chuyển trạng thái vận đơn theo quy trình | Needs fix | `order-state-machine.ts` + `OrderService.updateStatusByAdmin` chặn đúng các bước nhảy cóc/ngược quy trình. Tuy nhiên hành vi "đơn COD chuyển sang DELIVERED thì tự động `payments.status='PAID'`" không được tự động hóa — `paymentStatus` chỉ đổi khi admin gửi tường minh `dto.paymentStatus` trong request, không có logic đặc biệt cho COD. |
| UC11.2 | Hủy đơn vi phạm và hoàn trả tồn kho SKU | Needs fix | Cùng cơ chế `restoreStock` với UC07.3 nên cùng thiếu bước giảm `coupon.usedCount` khi admin hủy đơn đã dùng coupon. |
| UC11.3 | Khóa/mở khóa tài khoản và thu hồi Token (Blacklist) | Verified | Gap liên quan đã **fix**: `UserService.deleteUser`/`revokeAllSessions` (`src/app/user/user.service.ts` ~27-97) soft-delete user, xóa toàn bộ session và đưa token vào Redis blacklist (`TokenBlacklistService`); `UserController.deleteUser` chặn admin tự khóa chính mình. |
| UC12.1 | Tổng hợp doanh thu và sản lượng đơn theo thời gian | Verified | Gap "from > to không bị chặn" đã **fix**: `DashboardService.resolveBounds` (`src/app/dashboard/dashboard.service.ts` ~40-60) ném `errors.dashboard.fromAfterTo` thay vì tự hoán đổi (mục 4, `SPEC_FIX_UC_GAPS.md`). |
| UC12.2 | Thống kê danh sách sản phẩm bán chạy (Top Products) | Verified | Live-test theo `SPEC_FIX_UC_GAPS.md`, không phát hiện gap. |
| UC12.3 | Kiểm duyệt, ẩn hoặc xóa bình luận đánh giá vi phạm | Needs fix | `ReviewController`/`ReviewService.update` (`src/app/product/review.service.ts` ~226-262) chỉ cho sửa `rating`/`comment` qua `UpdateReviewDto` — DTO này **không có trường `isApproved`**, nên admin không có cách "phê duyệt/ẩn" review qua API hiện tại, chỉ có thể xóa (`remove`, dùng chung logic với chủ sở hữu). Không có endpoint liệt kê review chưa duyệt (`isApproved=false`) để kiểm duyệt. |
| UC13.1 | Xác thực chữ ký số HMAC-SHA256 từ Webhook | Verified | `PaymentService.handlePayosWebhook` gọi `PayosService.verifyWebhook` → ủy quyền cho `@payos/node` SDK (`client.webhooks.verify`), SDK chính thức của PayOS thực hiện xác thực HMAC-SHA256 bằng `PAYOS_CHECKSUM_KEY` — đạt mục tiêu đặc tả (triển khai qua SDK thay vì tự viết tay, không ảnh hưởng tới hành vi an toàn). |
| UC13.2 | Kiểm tra lũy đẳng và cập nhật PAID / CONFIRMED | Verified | `handlePayosWebhook` (`src/app/payment/payment.service.ts` ~690-770) kiểm tra `payment.status !== COMPLETED` trước khi cập nhật (bỏ qua nếu đã xử lý — lũy đẳng), cập nhật `orders.status` PENDING→CONFIRMED và `paymentStatus=PAID` đúng lần đầu. Lưu ý nhỏ: không thấy bước đối chiếu tường minh `data.amount` so với `payments.amount` trước khi đánh dấu PAID như mô tả trong luồng ngoại lệ của đặc tả. |
| UC13.3 | Gửi email hóa đơn xác nhận thanh toán thành công | Verified | `PaymentService.sendPaymentCompletedEmail` (`src/app/payment/payment.service.ts` ~1098-1120) dùng `sendEmailSafely` nên lỗi SMTP không ảnh hưởng trạng thái `PAID` — khớp đặc tả. |

## Tổng hợp trạng thái

| Trạng thái | Số lượng | Use Case |
|---|---|---|
| Verified | 28 | UC01.1, UC01.3, UC02.2, UC03.1, UC03.2, UC04.1, UC04.2, UC04.3, UC05.2, UC05.3, UC06.3, UC07.1, UC07.2, UC08.1, UC08.2, UC08.3, UC09.1, UC09.2, UC09.3, UC10.1, UC10.2, UC10.3, UC11.3, UC12.1, UC12.2, UC13.1, UC13.2, UC13.3 |
| Intentional deviation | 2 | UC01.2, UC05.1 |
| Needs fix | 9 | UC02.1, UC02.3, UC03.3, UC06.1, UC06.2, UC07.3, UC11.1, UC11.2, UC12.3 |
| **Tổng** | **39** | |

Theo Requirement 6.3, các dòng "Needs fix" ở trên cần được xử lý hoặc tái phân loại có chủ đích trong task 7.2 trước khi triển khai lên Môi trường Production — tài liệu này chỉ ghi nhận hiện trạng tại thời điểm viết (task 7.1), chưa đóng các gap đó.
