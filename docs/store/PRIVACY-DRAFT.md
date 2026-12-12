# Chính sách riêng tư và khai báo dữ liệu · BẢN NHÁP (12/12/2026)

**Trạng thái: nháp để Sếp duyệt, chưa công bố.** Viết theo mã hiện tại (`supabase/migrations`, `src/sync`, `app.json`). Chưa phải tư vấn pháp lý;
trước khi nộp Play cần: (1) chủ sản phẩm điền liên hệ, (2) đăng lên một địa chỉ web công khai, (3) có luồng xóa tài khoản chạy được (mục 4), (4) đối chiếu lại với bản build cuối.
Các chỗ cần Sếp quyết định đánh dấu **[SẾP QUYẾT]**.

## 1. Dữ liệu app xử lý (theo mã hiện tại)

| Dữ liệu | Lưu ở đâu | Khi nào rời máy | Mục đích |
|---|---|---|---|
| Lịch, sự kiện, việc, cài đặt (tiêu đề, ghi chú, địa điểm, ngày giờ) | Trên máy (IndexedDB web / SQLite Android) | **Chỉ khi bạn đăng nhập** và bật đồng bộ: gửi lên Supabase bảng `records` | Lưu trên máy; đồng bộ giữa thiết bị |
| Lịch sử các lần sửa | — | Khi đồng bộ: Supabase bảng `record_versions` (người dùng chỉ đọc được của chính mình) | Khôi phục khi sửa nhầm |
| Email hoặc tài khoản Google (tên đăng nhập, mã người dùng) | Supabase Auth | Khi bạn đăng nhập | Xác định tài khoản |
| Địa chỉ link lịch ICS bạn đăng ký | Trên máy | Nội dung link được lấy qua hàm `ics-proxy` của Supabase (máy chủ tải hộ để tránh lỗi CORS trên web) | Hiển thị lịch đăng ký |
| Bản sao lưu tự động (7 ngày) | Trên máy | Không | Khôi phục |
| Thông báo nhắc | Hệ điều hành Android (cục bộ) | Không gửi ra ngoài | Nhắc việc |

Không có: quảng cáo, thống kê/telemetry, SDK theo dõi, vị trí, danh bạ, ảnh, micro trên Android (nhập giọng nói chỉ có ở bản web và dùng chức năng của trình duyệt).
**Không dùng app mà không đăng nhập thì không có dữ liệu nào rời máy.**

Quyền Android trong `app.json`: thông báo (POST_NOTIFICATIONS), báo đúng giờ (SCHEDULE_EXACT_ALARM), nhắc lại sau khởi động máy (RECEIVE_BOOT_COMPLETED), rung (VIBRATE).

## 2. Bảng khai báo "Data safety" của Google Play (đề xuất)

| Loại dữ liệu | Thu thập | Chia sẻ | Bắt buộc? | Mục đích | Mã hóa khi truyền | Xóa được? |
|---|---|---|---|---|---|---|
| Địa chỉ email (Thông tin cá nhân) | Có, chỉ khi đăng nhập | Không | Không (đăng nhập tùy chọn) | Quản lý tài khoản | Có (HTTPS) | Có (xem mục 4) |
| Mã định danh người dùng | Có, khi đăng nhập | Không | Không | Quản lý tài khoản | Có | Có |
| Sự kiện lịch (Lịch) | Có, khi đồng bộ | Không | Không | Chức năng app | Có | Có |
| Nội dung khác của người dùng (việc, ghi chú) | Có, khi đồng bộ | Không | Không | Chức năng app | Có | Có |

"Chia sẻ = Không": Supabase là nhà cung cấp xử lý dữ liệu thay mặt app (không tính là chia sẻ theo hướng dẫn Play; **[SẾP QUYẾT]** xác nhận lại khi nộp).
Dữ liệu trên máy mà không đăng nhập không được tính là "thu thập" vì không rời máy.

## 3. Chính sách riêng tư (nội dung đăng công khai, tiếng Việt)

**Luma Calendar — Chính sách riêng tư.** Cập nhật: [ngày công bố].

Luma Calendar là ứng dụng lịch do [tên chủ sản phẩm / **[SẾP QUYẾT]**] phát hành. Liên hệ: [email hỗ trợ **[SẾP QUYẾT]**].

*Dữ liệu trên máy.* Lịch, sự kiện, việc và cài đặt của bạn được lưu trên thiết bị. Nếu bạn không đăng nhập, những dữ liệu này không được gửi đi đâu.

*Khi bạn đăng nhập.* Bạn có thể đăng nhập bằng email hoặc tài khoản Google để đồng bộ giữa các thiết bị. Khi đó chúng tôi lưu email (hoặc mã tài khoản Google), lịch, sự kiện, việc, cài đặt và lịch sử chỉnh sửa trên máy chủ của Supabase (khu vực Singapore). Mỗi tài khoản chỉ đọc được dữ liệu của chính mình.

*Link lịch ICS.* Nếu bạn đăng ký lịch bằng đường link, máy chủ của chúng tôi tải nội dung link đó thay bạn và không lưu lại.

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
- Nháp này đúng với mã ngày 12/12/2026. Phiên Astra đang sửa tách tài khoản và đồng bộ: nếu đổi dữ liệu gửi đi thì phải cập nhật lại mục 1 và 2.
- Supabase gói miễn phí tự tạm dừng khi lâu không dùng (ảnh hưởng chức năng đăng nhập chứ không ảnh hưởng quyền riêng tư).
