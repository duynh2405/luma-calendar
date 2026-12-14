# Tình trạng dự án

**Cập nhật:** 14/12/2026 · **Phiên bản:** 0.5.0 (mã nguồn, chưa phát hành) · [Kiểm định 0.3.0](RC-030.md) · [Hiệu năng](HIEU-NANG.md) · [Hướng dẫn](HUONG-DAN-SU-DUNG.md) · **Đang làm:** M9 (kiểm thử, hoàn thiện), sau đó build APK một lần.
Trạng thái duyệt: M0, M1 đã xác nhận · M2, M3, M4, M5, M7, M8 chờ chủ sản phẩm thử và duyệt · M6 đã bỏ.

Cách đọc bảng: **Có mã** = đã viết trong mã nguồn (nhiều phần từ M5 trở đi chưa commit). **Test tự động** = có Vitest/SQL phủ phần lõi (`npm test`).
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
| Tóm tắt buổi sáng (mặc định tắt) | có mã | có mã | digest | web: em đã bật thử, chưa chờ thông báo thật. Android: chưa |
| Hướng dẫn pin và gửi thử | không áp dụng | có mã | không | chưa (cần APK 0.5.0) |
| Hoãn nhắc 10 phút / 1 giờ | không có | có mã | không (phần gắn vào hệ điều hành) | chưa |
| Đăng nhập email (mã OTP), đồng bộ Supabase | có mã | có mã | engine, merge, RLS (supabase/tests) | web: có. Android: chưa chắc đồng bộ chạy |
| Đăng nhập Google | có mã | có mã | không | web: em thử thành công 12/12 (tài khoản Test user). Android: chưa |
| Sao lưu tự động hằng ngày (giữ 7), khôi phục | có mã | có mã | không riêng | chưa |
| Xuất/nhập JSON, nhập .ics | có mã | có mã | ics parse, model | web: JSON (M1); nhập lại .ics vừa xuất không trùng. Android thật: chưa |
| Đăng ký lịch qua link ICS | có mã | có mã | ics parse | chưa |
| PWA (cài như app, offline), gồm iPhone | có mã, đang chạy ở https://luma-calendar.expo.app | không áp dụng | không | em (14/12): Chrome cỡ iPhone, mở khi mất mạng, tạo và lưu sự kiện. **iPhone/Safari thật: chưa** |
| Nhãn phiên bản (góc dưới) + pop-up cập nhật OTA | nhãn: có | có | không | Android: chủ sản phẩm thấy pop-up hoạt động (12/12) |
| Dòng thời gian (M5) | có mã | có mã (chạm để mở; kéo chỉ bằng chuột) | timeline | web (Chrome máy bàn): kéo dời, kéo dài. Android/iPhone thật: chưa |
| Chế độ xem đã lưu (M5) | có mã | có mã | không riêng | web: lưu chế độ xem. Android/iPhone thật: chưa |
| Bảng lệnh Ctrl+K (M5) | có mã | có mã (mở từ nút tìm kiếm) | không | web: chưa ghi nhận thử từng lệnh. Android/iPhone thật: chưa |
| Cảnh báo trùng giờ 30 ngày tới (M5) | có mã | có mã | conflicts | web: đã thử. Android/iPhone thật: chưa |
| Xuất .ics (M8) | có mã | có mã | ics write | web: 73 sự kiện, không trùng UID, nhập lại không trùng. Chưa mở bằng Google/Apple/Outlook. Android: chưa |
| Link mở app (M8) | `?day=` `?event=` `?task=` `?new=1` | `lumacalendar://` | không riêng | web: đã thử, gồm id lạ và tải lại không mở lại. Android: chưa |
| Widget Android "Luma: Sắp tới" (M8) | không áp dụng | có mã (4×2, làm mới 30 phút) | widget items | chỉ kiểm manifest và XML sinh ra; chưa Gradle APK, chưa thử máy thật. iOS: không có |
| Giao diện điện thoại (M7) | có mã | có mã | không | web cỡ điện thoại trong Chrome giả lập. Android/iPhone thật: chưa |
| Tối ưu khi nhiều dữ liệu (M9) | có mã | có mã | perf, scale | web: đo bằng Chrome headless. Điện thoại thật: chưa đo |

**Kiểm tự động hiện tại (14/12):** 313 test Vitest, `npm run typecheck`, `npm run lint` đều qua. Expo Doctor và xuất gói Android/web chạy lần cuối trước khi có M9; chạy lại trước khi build APK.

## Đã biết còn thiếu
- Nhập tệp .ics vừa xuất vào chính máy đó sẽ tạo một lịch bản sao.
- Sự kiện trùng giờ bị hẹp ở Tuần / 3 ngày trên điện thoại; xoay ngang dùng bố cục máy tính bảng.
- Dòng thời gian và xem tuần còn chậm trên máy yếu khi dữ liệu rất lớn (xem [HIEU-NANG.md](HIEU-NANG.md)).
- Đăng nhập không tự chuyển dữ liệu tạo lúc chưa đăng nhập vào tài khoản.
- iPhone (PWA): chưa thử trên máy thật; đã thêm địa chỉ web chính vào Redirect URLs của Supabase (14/12), chưa thử đăng nhập Google ở đó; nhắc khi đóng app (Web Push) đã chạy trên máy chủ thật từ 14/12 nhưng chưa thử tới iPhone.
- Xuất/nhập file và nhắc việc thật trên Android chưa thử; Web Push (nhắc khi đóng trình duyệt): đã áp lên Supabase và địa chỉ chính (14/12). Em đã thử bộ hẹn giờ → hàm `push` → Chrome thật, nhận đúng phút. Chưa thử: đăng nhập rồi bấm "Bật nhắc khi đóng app" trong app, và iPhone thật.
- Đã có giao diện xóa tài khoản và mã gọi máy chủ. Chưa kiểm chứng toàn bộ quy trình trên môi trường thử, trạng thái URL công khai hoặc việc xử lý bản sao trên máy.
- Tách dữ liệu theo tài khoản khi đổi người đăng nhập chưa kiểm chứng (xem `docs/PLAY-PLAN.md`, mục P0).
- Màn "Hôm nay" đã được thay bằng "Công việc sắp tới".

## Hạ tầng và vận hành
- Supabase gói miễn phí tự **tạm dừng** khi lâu không dùng; khi đó đăng nhập/đồng bộ không chạy cho tới khi bấm Resume (xem `docs/RELEASE.md`).
- Đăng nhập Google: app Google Cloud đang ở chế độ Testing, chỉ email trong danh sách Test users đăng nhập được.

## Việc kế tiếp
Xem `docs/ROADMAP.md`: hoàn thiện M9, đưa bản web mới lên, build APK 0.5.0 một lần, thử trên Android và iPhone thật, rồi chờ duyệt. Chia sẻ lịch / giao việc để sau. `docs/PLAY-PLAN.md` (đề xuất đưa lên Google Play, chờ chủ sản phẩm duyệt).
