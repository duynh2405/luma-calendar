# Bảng QA thủ công

Chưa chạy thì để trống cột Kết quả. Điền khi thử thật; mỗi dòng một máy/bản build. Đối chiếu `docs/PLAY-PLAN.md`.

Cách điền: **Máy** (ví dụ Pixel 8) · **OS** · **Build** (APK/OTA id hoặc web) · **Kết quả**: Đạt / Lỗi / Không thử · **Bằng chứng**: ảnh, ghi chú, giờ dự kiến và giờ thực tế (với nhắc).

| Nhóm | Mã | Bước | Mong đợi | Máy | OS | Build | Thực tế | Kết quả | Bằng chứng |
|---|---|---|---|---|---|---|---|---|---|
| Tài khoản | T1 | Máy A offline: tạo 1 việc. Đăng nhập tài khoản A. Đăng xuất. Đăng nhập tài khoản B. | B không thấy việc của A; không có nhắc của A; không gửi bản ghi A lên tài khoản B |  |  |  |  |  |  |
| Tài khoản | T2 | Đăng xuất khi đang đồng bộ (mạng chậm). Đăng nhập B. Để kết quả mạng của A về muộn. | Dữ liệu A không lẫn vào B |  |  |  |  |  |  |
| Tài khoản | T3 | Đăng nhập lại A sau T1. | A vẫn đủ dữ liệu cũ |  |  |  |  |  |  |
| Tài khoản | T4 | Khởi động lại app sau T1 khi đang là B. | Vẫn là dữ liệu B; không hồi sinh dữ liệu A |  |  |  |  |  |  |
| Tài khoản | T5 | Đăng nhập Google bằng tài khoản trong danh sách Test users (web, Android). | Vào được; Cài đặt hiện đúng email; đồng bộ chạy |  |  |  |  |  |  |
| Tài khoản | T6 | Đăng nhập Google bằng email KHÔNG nằm trong Test users. | Google từ chối; app không treo, có thông báo lỗi rõ |  |  |  |  |  |  |
| Tài khoản | T7 | Hủy giữa chừng ở trình duyệt đăng nhập (Android). | Về lại app, vẫn chưa đăng nhập, không lỗi |  |  |  |  |  |  |
| Lưu bền | L1 | Tạo việc, đóng app ngay (vuốt tắt), mở lại. | Việc còn nguyên |  |  |  |  |  |  |
| Lưu bền | L2 | Hết dung lượng / lỗi ghi (mô phỏng). | Thấy cảnh báo chưa lưu được; không báo 'đã lưu' |  |  |  |  |  |  |
| Lưu bền | L3 | Tạo 50 việc liên tiếp rất nhanh rồi tắt app. | Đủ 50 việc sau khi mở lại |  |  |  |  |  |  |
| Nhắc việc | N1 | Việc có nhắc 10 phút trước; màn hình khóa. | Thông báo đúng giờ (±1 phút) |  |  |  |  |  |  |
| Nhắc việc | N2 | Bật tiết kiệm pin / Samsung, Xiaomi tối ưu pin. | Ghi lại có nhắc đúng không; ghi giới hạn |  |  |  |  |  |  |
| Nhắc việc | N3 | Khởi động lại điện thoại, không mở app. | Nhắc vẫn đến |  |  |  |  |  |  |
| Nhắc việc | N4 | Đổi múi giờ điện thoại. | Giờ nhắc theo múi giờ cài trong app, không mất, không trùng |  |  |  |  |  |  |
| Nhắc việc | N5 | Sửa giờ sự kiện sát giờ nhắc. | Nhắc cũ hủy, nhắc mới đúng |  |  |  |  |  |  |
| Nhắc việc | N6 | Bấm Hoãn 10 phút rồi xóa sự kiện. | Bản hoãn không còn nhắn nữa (hiện chưa đảm bảo, ghi kết quả thật) |  |  |  |  |  |  |
| Nhắc việc | N7 | Tắt quyền thông báo. | App báo rõ cách bật lại; không lỗi |  |  |  |  |  |  |
| Nhắc việc | N8 | Sự kiện lặp hằng ngày có nhắc, nhiều ngày không mở app. | Mỗi lần lặp một nhắc, không thiếu không trùng |  |  |  |  |  |  |
| Nhắc việc | N9 | Giờ yên lặng 22:00–07:00; nhắc đặt 23:00. | Nhắc đến lúc 07:00 |  |  |  |  |  |  |
| Nhắc việc | N10 | Việc quá hạn có bật nhắc. | Nhắc lúc 09:00 mỗi sáng, tối đa 7 ngày |  |  |  |  |  |  |
| Dữ liệu | D1 | Web: xuất JSON, xóa dữ liệu trình duyệt, nhập JSON. | Khôi phục đủ |  |  |  |  |  |  |
| Dữ liệu | D2 | Nhập lại cùng file lần hai. | Không nhân đôi |  |  |  |  |  |  |
| Dữ liệu | D3 | Nhập file JSON hỏng / hủy chọn file. | Thông báo lỗi rõ, dữ liệu giữ nguyên |  |  |  |  |  |  |
| Dữ liệu | D4 | Khôi phục từ bản sao lưu tự động. | Chỉ thêm/cập nhật bản ghi mới hơn |  |  |  |  |  |  |
| Dữ liệu | D5 | Android: mở Cài đặt → Dữ liệu. | Không còn nút nào bấm không phản hồi (nút file đã ẩn, có chú thích) |  |  |  |  |  |  |
| Cập nhật | U1 | Đẩy eas update; mở lại app trên điện thoại. | Pop-up hiện; Để sau thu nhỏ thành nút; Cập nhật ngay áp dụng; nhãn phiên bản đổi |  |  |  |  |  |  |
| Giao diện | G1 | Mở app lần đầu mỗi ngày. | Vào lịch Tháng |  |  |  |  |  |  |
| Giao diện | G2 | Lịch Tháng trên 320/360/412 dp, chữ 150%. | Ngày dương và âm không đè nhau |  |  |  |  |  |  |
| Giao diện | G3 | Chuyển Sáng/Tối, đọc bằng TalkBack. | Tương phản đủ; nút có nhãn đọc |  |  |  |  |  |  |
| Giao diện | G4 | Luồng của người mới: xem lịch thứ sáu; thêm việc ngày mai; đặt giỗ âm hằng năm; sửa một lần; tìm việc đã xóa. | ≥ 4/5 người tự hoàn thành mỗi luồng, không ai sửa nhầm cả chuỗi |  |  |  |  |  |  |
