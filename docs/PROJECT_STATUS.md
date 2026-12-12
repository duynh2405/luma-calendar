# Tình trạng dự án

**Cập nhật:** 12/12/2026 · **Phiên bản:** 0.2.0 · **Đang làm:** M4 (nhắc việc, bản Android) · Chủ sản phẩm chưa duyệt M2, M3, M4.
Trạng thái duyệt: M0, M1 đã xác nhận · M2 chờ kiểm thử của chủ sản phẩm · M3, M4 chưa duyệt (đang làm).

Cách đọc bảng: **Có mã** = đã viết và nằm trong git. **Test tự động** = có Vitest/SQL phủ phần lõi (`npm test`).
**Đã chạy thử** = có người hoặc em đã thao tác thật ở đúng nền tảng (không tính test tự động). Ô trống / "chưa" = chưa kiểm.

| Tính năng | Web | Android (APK) | Test tự động | Đã chạy thử |
|---|---|---|---|---|
| Lịch Ngày · 3 ngày · Tuần · Tháng · Lịch trình, lịch âm, Can Chi, ngày lễ | có mã | có mã | lõi lịch âm, layout, thời gian | web: chủ sản phẩm (M1). Android: chủ sản phẩm đã xem lịch tháng trên điện thoại (12/12) |
| Mở app vào lịch Tháng (mặc định) | có mã | có mã (qua cập nhật OTA) | không | web: em đã mở thử. Android: chưa |
| Sự kiện, nhiều lịch, thùng rác, Hoàn tác | có mã | có mã | store, model | web: chủ sản phẩm (M1). Android: chưa |
| Lặp lại dương/âm, sửa một lần / các lần sau / tất cả | có mã | có mã | recurrence | web: em (M2). Android: chưa |
| Công việc, việc con, danh sách kiểm, lên lịch làm | có mã | có mã | store, rules | web: em (M2). Android: chưa |
| Tạo nhanh tiếng Việt, tìm kiếm không dấu | có mã | có mã | quickadd, parse | web: em (M2). Android: chưa |
| Nhập giọng nói | có mã (web) | không có | voice (phân tích câu) | chưa |
| Nhắc việc: giờ nhắc, giờ yên lặng, nhắc quá hạn | có mã (chỉ khi tab đang mở) | có mã (thông báo cục bộ) | reminders | chưa thử gửi thông báo thật |
| Hoãn nhắc 10 phút / 1 giờ | không có | có mã | không (phần gắn vào hệ điều hành) | chưa |
| Đăng nhập email (mã OTP), đồng bộ Supabase | có mã | có mã | engine, merge, RLS (supabase/tests) | web: có. Android: chưa chắc đồng bộ chạy |
| Đăng nhập Google | có mã | có mã | không | web: em thử thành công 12/12 (tài khoản Test user). Android: chưa |
| Sao lưu tự động hằng ngày (giữ 7), khôi phục | có mã | có mã | không riêng | chưa |
| Xuất/nhập JSON, nhập .ics | có mã | **ẩn** (chưa làm file native) | ics parse, model | web: có (M1). Android: không có tính năng |
| Đăng ký lịch qua link ICS | có mã | có mã | ics parse | chưa |
| PWA (cài như app, offline) | có mã | không áp dụng | không | chưa |
| Nhãn phiên bản (góc dưới) + pop-up cập nhật OTA | nhãn: có | có | không | Android: chủ sản phẩm thấy pop-up hoạt động (12/12) |

**Kiểm tự động hiện tại:** 220 test Vitest, `npm run typecheck`, `npm run lint` đều qua (12/12).

## Đã biết còn thiếu
- Xuất/nhập file và nhắc việc thật trên Android chưa thử; Web Push (nhắc khi đóng trình duyệt) chưa làm.
- Chưa có xóa tài khoản trong app, chưa có chính sách riêng tư công khai (cần cho Google Play).
- Tách dữ liệu theo tài khoản khi đổi người đăng nhập chưa kiểm chứng (xem `docs/PLAY-PLAN.md`, mục P0).
- Màn "Hôm nay" đã được thay bằng "Công việc sắp tới".

## Hạ tầng và vận hành
- Supabase gói miễn phí tự **tạm dừng** khi lâu không dùng; khi đó đăng nhập/đồng bộ không chạy cho tới khi bấm Resume (xem `docs/RELEASE.md`).
- Đăng nhập Google: app Google Cloud đang ở chế độ Testing, chỉ email trong danh sách Test users đăng nhập được.

## Việc kế tiếp
Xem `docs/ROADMAP.md` (M4 còn: tóm tắt ngày, Web Push, hướng dẫn tắt tối ưu pin) và `docs/PLAY-PLAN.md` (đề xuất đưa lên Google Play, chờ chủ sản phẩm duyệt).
