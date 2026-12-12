# Chính sách riêng tư và khai báo dữ liệu · BẢN NHÁP (12/12/2026)

**Trạng thái: nháp để Sếp duyệt, chưa công bố.** Viết theo mã hiện tại (`supabase/migrations`, `src/sync`, `app.json`). Chưa phải tư vấn pháp lý;
trước khi nộp Play cần: (1) chủ sản phẩm điền liên hệ, (2) đăng lên một địa chỉ web công khai, (3) có luồng xóa tài khoản chạy được (mục 4), (4) đối chiếu lại với bản build cuối.
Các chỗ cần Sếp quyết định đánh dấu **[SẾP QUYẾT]**.

## 1. Dữ liệu app xử lý (theo mã hiện tại)

| Dữ liệu | Lưu ở đâu | Khi nào rời máy | Mục đích |
|---|---|---|---|
| Lịch, sự kiện, việc, cài đặt (tiêu đề, ghi chú, địa điểm, ngày giờ) | Trên máy (IndexedDB web / SQLite Android) | **Chỉ khi bạn đăng nhập** (đồng bộ tự động) gửi lên Supabase bảng `records` | Lưu trên máy; đồng bộ giữa thiết bị |
| Lịch sử các lần sửa | — | Khi đồng bộ: Supabase bảng `record_versions` (người dùng chỉ đọc được của chính mình) | Khôi phục khi sửa nhầm |
| Email hoặc tài khoản Google (tên đăng nhập, mã người dùng) | Supabase Auth | Khi bạn đăng nhập | Xác định tài khoản |
| Địa chỉ link lịch ICS bạn đăng ký | Trên máy | Tải trực tiếp từ nhà cung cấp. Nếu thất bại, chỉ chuyển URL qua Supabase `ics-proxy` khi phiên đăng nhập khớp hồ sơ hiện tại | Hiển thị lịch đăng ký |
| Tọa độ thành phố và tên địa danh bạn gõ tìm cho tab Thời tiết (không GPS) | Trên máy (thành phố + dự báo gần nhất) | Gửi tới Open-Meteo (dịch vụ miễn phí, không khóa, không tài khoản); không gửi dữ liệu lịch hay danh tính | Hiển thị dự báo 5 ngày |
| Bản sao lưu nội bộ (giữ tối đa 7 bản sau khi dọn) | Trên máy | Không | Khôi phục |
| Thông báo nhắc | Hệ điều hành Android (cục bộ) | Không gửi ra ngoài | Nhắc việc |

Không có: quảng cáo, thống kê/telemetry, SDK theo dõi, vị trí, danh bạ, ảnh, micro trên Android (nhập giọng nói chỉ có ở bản web và dùng chức năng của trình duyệt).
Lịch khách không tự đồng bộ. Cần đánh giá riêng việc tải lịch ICS, kiểm tra cập nhật và dữ liệu dịch vụ.

Quyền Android trong `app.json`: thông báo (POST_NOTIFICATIONS), báo đúng giờ (SCHEDULE_EXACT_ALARM), nhắc lại sau khởi động máy (RECEIVE_BOOT_COMPLETED), rung (VIBRATE).

## 2. Bảng khai báo "Data safety" của Google Play (đề xuất)

| Loại dữ liệu | Thu thập | Chia sẻ | Bắt buộc? | Mục đích | Mã hóa khi truyền | Xóa được? |
|---|---|---|---|---|---|---|
| Địa chỉ email (Thông tin cá nhân) | Có, chỉ khi đăng nhập | Không | Không (đăng nhập tùy chọn) | Quản lý tài khoản | Có (HTTPS) | Chưa triển khai |
| Mã định danh người dùng | Có, khi đăng nhập | Không | Không | Quản lý tài khoản | Có | Chưa triển khai |
| Sự kiện lịch (Lịch) | Có, khi đồng bộ | Không | Không | Chức năng app | Có | Chưa triển khai |
| Nội dung khác của người dùng (việc, ghi chú) | Có, khi đồng bộ | Không | Không | Chức năng app | Có | Chưa triển khai |

"Chia sẻ = Không": Supabase là nhà cung cấp xử lý dữ liệu thay mặt app (không tính là chia sẻ theo hướng dẫn Play; **[SẾP QUYẾT]** xác nhận lại khi nộp).
Cần xác minh riêng các yêu cầu mạng ở chế độ khách, URL chứa mã truy cập, log và thời hạn lưu của từng nhà cung cấp trước khi khai báo.

## 3. Chính sách riêng tư (nội dung đăng công khai, tiếng Việt)

**Luma Calendar — Chính sách riêng tư.** Cập nhật: [ngày công bố].

Luma Calendar là ứng dụng lịch do [tên chủ sản phẩm / **[SẾP QUYẾT]**] phát hành. Liên hệ: [email hỗ trợ **[SẾP QUYẾT]**].

*Dữ liệu trên máy.* Lịch, sự kiện, việc và cài đặt của bạn được lưu trên thiết bị. Lịch khách được lưu riêng và không tự đồng bộ khi đăng nhập. Đăng xuất vẫn giữ bản cục bộ của tài khoản trên thiết bị. Các tệp JSON bạn xuất có thể chứa nội dung riêng tư và vẫn tồn tại sau khi gỡ ứng dụng.

*Khi bạn đăng nhập.* Bạn có thể đăng nhập bằng email hoặc tài khoản Google để đồng bộ giữa các thiết bị. Khi đó chúng tôi lưu email (hoặc mã tài khoản Google), lịch, sự kiện, việc, cài đặt và lịch sử chỉnh sửa trên máy chủ của Supabase. Mỗi tài khoản chỉ đọc được dữ liệu của chính mình.

*Link lịch ICS.* Ứng dụng tải lịch trực tiếp từ địa chỉ bạn đăng ký, kể cả khi dùng lịch khách. Nếu không tải được và bạn đã đăng nhập, ứng dụng có thể chuyển toàn bộ đường dẫn, bao gồm mã truy cập nếu có, cho máy chủ Supabase để tải hộ. Các sự kiện nhập vào lịch tài khoản sẽ được đồng bộ.

*Chúng tôi không* hiển thị quảng cáo, không bán hay chia sẻ dữ liệu cho bên thứ ba vì mục đích quảng cáo, không dùng công cụ theo dõi hay thống kê hành vi.

*Thông báo.* Nhắc việc được tạo ngay trên máy bằng hệ điều hành; nội dung nhắc không gửi qua máy chủ.

*Xóa dữ liệu.* Bạn có thể xóa dữ liệu trên máy bằng cách gỡ ứng dụng. Để xóa tài khoản và toàn bộ dữ liệu trên máy chủ, xem trang [địa chỉ trang xóa tài khoản]. Dữ liệu được xóa trong vòng [30 ngày **[SẾP QUYẾT]**].

*Trẻ em.* Ứng dụng không nhắm tới trẻ dưới 13 tuổi.

*Thay đổi.* Nếu chính sách đổi, chúng tôi cập nhật trang này và ngày ở đầu.

## 4. Xóa tài khoản: việc còn thiếu (không nằm trong nháp này)

Repo chưa có luồng xóa. Cần (đụng máy chủ và bảo mật, nên **phải được Sếp duyệt trước**):
1. Một hàm xóa phía máy chủ (xóa người dùng trong `auth.users`; `records` và `record_versions` đã có `on delete cascade` nên xóa theo).
2. Nút "Xóa tài khoản" trong app (Cài đặt → Tài khoản), yêu cầu xác nhận.
3. Một trang web công khai hướng dẫn yêu cầu xóa (Play yêu cầu cả hai).
4. Thử: xóa rồi đăng nhập lại không tái tải dữ liệu cũ; thử trên môi trường Supabase thử, không dùng tài khoản thật.

## 5. Ghi chú đối chiếu
- Đối chiếu bản phát hành thực tế, vùng lưu trữ và chính sách log trước khi công bố.
- Supabase gói miễn phí tự tạm dừng khi lâu không dùng (ảnh hưởng chức năng đăng nhập chứ không ảnh hưởng quyền riêng tư).
