# Requirements Document

## Introduction

Tài liệu này định nghĩa các tiêu chí phải đạt được trước khi hệ thống thương mại điện tử (backend NestJS + frontend Next.js) được triển khai lên môi trường phục vụ người dùng thật. Phạm vi bao gồm: quản lý bí mật cấu hình, độ tin cậy của dịch vụ gửi email và lưu trữ ảnh, toàn vẹn dữ liệu quan hệ, kiểm thử tự động, xử lý dứt điểm các khoảng hở giữa tài liệu Use Case và hành vi thực tế, cấu hình bảo mật mạng, và khả năng giám sát/khôi phục sự cố. Tài liệu không bao phủ việc thiết kế lại nghiệp vụ hiện có — chỉ tập trung vào điều kiện cần để triển khai an toàn, ổn định những gì đã xây dựng.

## Glossary

- **Hệ thống**: Toàn bộ backend NestJS và frontend Next.js của nền tảng thương mại điện tử đang được phát triển.
- **Môi trường Production**: Môi trường triển khai phục vụ người dùng thật, phân biệt với môi trường phát triển (development) cục bộ.
- **Secret**: Giá trị cấu hình bí mật gồm API key, service-role key, mật khẩu dịch vụ gửi email, khóa ký phiên đăng nhập.
- **Quản trị viên**: Người dùng có vai trò ADMIN trong Hệ thống.
- **Pipeline CI/CD**: Quy trình tự động thực hiện build, chạy Kiểm thử tự động và triển khai mã nguồn.
- **Kiểm thử tự động**: Unit test và kiểm thử đầu-cuối (E2E) chạy không cần can thiệp thủ công.
- **Dữ liệu quan hệ**: Dữ liệu có khóa ngoại liên kết giữa các bảng, ví dụ `products.category_id` tham chiếu `categories.id`.
- **Dịch vụ lưu trữ ảnh**: Dịch vụ lưu trữ tệp nhị phân cho ảnh sản phẩm (hiện là Supabase Storage).
- **Dịch vụ gửi email**: Dịch vụ SMTP dùng để gửi email giao dịch (xác thực tài khoản, đặt lại mật khẩu, hóa đơn xác nhận).
- **Use Case**: Một ca sử dụng con được đặc tả trong tài liệu `UsecaseReport.txt`.

## Requirements

### Requirement 1: Quản lý Secret an toàn

**User Story:** Là kỹ sư vận hành, tôi muốn toàn bộ Secret được tách khỏi mã nguồn và nạp an toàn khi chạy ở Môi trường Production, để thông tin xác thực không bị rò rỉ qua kho mã nguồn.

#### Acceptance Criteria

1. THE Hệ thống SHALL NOT lưu giá trị Secret trong bất kỳ tệp nào được theo dõi bởi hệ thống kiểm soát phiên bản.
2. WHEN Hệ thống khởi động ở Môi trường Production, THE Hệ thống SHALL nạp toàn bộ Secret từ biến môi trường của tiến trình hoặc một trình quản lý secret, không từ tệp `.env` được commit.
3. IF một Secret bắt buộc bị thiếu khi Hệ thống khởi động ở Môi trường Production, THEN THE Hệ thống SHALL dừng khởi động và ghi log lỗi nêu rõ tên biến còn thiếu.

### Requirement 2: Dịch vụ gửi email đạt chuẩn Production

**User Story:** Là chủ hệ thống, tôi muốn Dịch vụ gửi email dùng cấu hình đạt chuẩn Production, để email giao dịch được gửi ổn định và không bị nhà cung cấp email chặn.

#### Acceptance Criteria

1. THE Hệ thống SHALL gửi email giao dịch qua một Dịch vụ gửi email có giới hạn gửi và danh tiếng gửi thư phù hợp quy mô Môi trường Production.
2. WHERE Môi trường Production được kích hoạt, THE Hệ thống SHALL NOT sử dụng tài khoản email cá nhân miễn phí làm Dịch vụ gửi email.
3. IF Dịch vụ gửi email phản hồi lỗi, THEN THE Hệ thống SHALL ghi log lỗi kèm chi tiết nguyên nhân.
4. IF Dịch vụ gửi email phản hồi lỗi, THEN THE Hệ thống SHALL NOT làm thất bại giao dịch nghiệp vụ đang được xử lý.

### Requirement 3: Lưu trữ ảnh ổn định và có khả năng phục hồi

**User Story:** Là Quản trị viên, tôi muốn Dịch vụ lưu trữ ảnh hoạt động ổn định và có thể phục hồi, để ảnh sản phẩm không bị mất khi dịch vụ gặp sự cố.

#### Acceptance Criteria

1. THE Hệ thống SHALL lưu trữ ảnh sản phẩm tại một Dịch vụ lưu trữ ảnh có cấu hình chống mất dữ liệu khi dịch vụ tạm dừng hoặc khởi động lại.
2. THE Hệ thống SHALL lưu đường dẫn và metadata ảnh trong cơ sở dữ liệu quan hệ độc lập với chính tệp ảnh, để có thể đối chiếu và tải lại khi tệp bị mất.
3. WHEN một lượt tải ảnh lên thất bại một phần (tệp đã lưu trữ thành công nhưng phản hồi API báo lỗi), THE Hệ thống SHALL cung cấp cách phát hiện và loại bỏ bản ghi ảnh trùng lặp phát sinh từ lần thử lại.

### Requirement 4: Toàn vẹn dữ liệu quan hệ

**User Story:** Là Quản trị viên, tôi muốn dữ liệu quan hệ giữa các bảng được xác thực đúng, để sản phẩm luôn hiển thị đúng danh mục và thông tin liên quan.

#### Acceptance Criteria

1. WHEN một sản phẩm được tạo hoặc cập nhật, THE Hệ thống SHALL xác thực `categoryId` được gửi lên tham chiếu tới một danh mục đang tồn tại và chưa bị xóa mềm.
2. IF `categoryId` được gửi lên không tồn tại hoặc đã bị xóa mềm, THEN THE Hệ thống SHALL từ chối yêu cầu với HTTP 400 kèm thông báo nêu rõ nguyên nhân.
3. THE Hệ thống SHALL cung cấp một tác vụ kiểm tra toàn vẹn Dữ liệu quan hệ có thể chạy theo yêu cầu trước khi triển khai lên Môi trường Production.

### Requirement 5: Kiểm thử tự động trước khi triển khai

**User Story:** Là kỹ sư vận hành, tôi muốn các luồng nghiệp vụ trọng yếu được bao phủ bởi Kiểm thử tự động, để lỗi hồi quy bị phát hiện trước khi lên Môi trường Production.

#### Acceptance Criteria

1. THE Hệ thống SHALL có Kiểm thử tự động bao phủ các luồng: đăng ký và đăng nhập, đặt hàng và thanh toán, hủy đơn và hoàn tồn kho, khóa/mở khóa tài khoản người dùng.
2. WHEN mã nguồn được đẩy lên nhánh triển khai, THE Pipeline CI/CD SHALL chạy toàn bộ Kiểm thử tự động trước khi cho phép triển khai.
3. IF bất kỳ Kiểm thử tự động nào thất bại, THEN THE Pipeline CI/CD SHALL chặn việc triển khai lên Môi trường Production.

### Requirement 6: Đóng các khoảng hở Use Case còn tồn đọng

**User Story:** Là chủ sản phẩm, tôi muốn các khoảng hở giữa tài liệu Use Case và hành vi thực tế của Hệ thống được ghi nhận và xử lý có chủ đích, để hành vi triển khai nhất quán với tài liệu đã duyệt.

#### Acceptance Criteria

1. THE Hệ thống SHALL có một tài liệu liệt kê đầy đủ các Use Case chưa được kiểm thử trực tiếp, kèm trạng thái: đã xác minh, lệch tài liệu có chủ đích, hoặc cần sửa.
2. WHERE một hành vi lệch so với tài liệu Use Case được chấp nhận có chủ đích, THE Hệ thống SHALL ghi nhận lý do chấp nhận trong tài liệu đặc tả tương ứng.
3. THE Hệ thống SHALL NOT còn Use Case nào ở trạng thái "cần sửa" chưa được xử lý trước khi triển khai lên Môi trường Production.

### Requirement 7: Cấu hình bảo mật mạng cho domain Production thật

**User Story:** Là kỹ sư vận hành, tôi muốn CORS, giới hạn tần suất request và logging được cấu hình đúng cho domain Production thật, để Hệ thống không bị khai thác hoặc rò rỉ thông tin nhạy cảm.

#### Acceptance Criteria

1. WHERE Môi trường Production được kích hoạt, THE Hệ thống SHALL chỉ chấp nhận request CORS từ danh sách domain Production đã được cấu hình tường minh.
2. THE Hệ thống SHALL áp dụng giới hạn tần suất request cho mọi endpoint công khai ở Môi trường Production.
3. THE Hệ thống SHALL NOT ghi giá trị Secret hoặc dữ liệu nhạy cảm của người dùng (mật khẩu, token phiên) vào log ứng dụng ở bất kỳ môi trường nào.

### Requirement 8: Khả năng giám sát và khôi phục khi sự cố

**User Story:** Là kỹ sư vận hành, tôi muốn có endpoint kiểm tra tình trạng Hệ thống và quy trình khôi phục rõ ràng, để phát hiện và xử lý sự cố nhanh chóng ở Môi trường Production.

#### Acceptance Criteria

1. THE Hệ thống SHALL cung cấp một endpoint kiểm tra tình trạng phản ánh đúng trạng thái kết nối tới PostgreSQL, Redis và Dịch vụ lưu trữ ảnh.
2. IF endpoint kiểm tra tình trạng phát hiện một phụ thuộc không khả dụng, THEN THE Hệ thống SHALL trả về mã trạng thái phản ánh tình trạng suy giảm thay vì báo trạng thái khỏe mạnh sai lệch.
3. THE Hệ thống SHALL có tài liệu quy trình khôi phục cho trường hợp triển khai lên Môi trường Production thất bại.
