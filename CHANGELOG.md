# Changelog

## [0.5.0] – chưa phát hành (cập nhật 14/12/2026) — M3, M4, M5, M7 (mobile), M8, M9

Gộp mọi thay đổi từ sau 0.2.0. Đã đưa lên bản web chính ngày 14/12 (BUILD `6ac5451e3554`). Chưa thử trên Android và iPhone thật.

### Thêm
- **Dòng thời gian (M5):** mỗi lịch một hàng, xem 2 tuần / 1 tháng / 3 tháng, công việc có tiến độ và mốc hạn; chuột kéo để dời hoặc đổi ngày kết thúc.
- **Chế độ xem đã lưu (M5):** nhớ kiểu xem và các lịch đang bật.
- **Bảng lệnh Ctrl+K (M5):** lệnh nằm cùng hộp tìm kiếm.
- **Cảnh báo trùng giờ 30 ngày tới (M5)** ở màn Công việc sắp tới.
- **Xuất .ics (M8)** các lịch đang bật; **nhập .ics trên Android** (chưa thử máy thật).
- **Link mở app (M8):** `lumacalendar://` trên Android và tham số `?day=`, `?event=`, `?task=`, `?new=1` trên web.
- **Widget Android (M8):** "Luma: Sắp tới", cỡ 4×2, tự làm mới 30 phút. Mã đã có, chưa build APK, chưa thử trên máy thật.
- **Tài liệu (M9):** [hướng dẫn sử dụng](docs/HUONG-DAN-SU-DUNG.md), [số đo hiệu năng](docs/HIEU-NANG.md).
- **Tóm tắt buổi sáng:** một thông báo gom lịch, việc trong ngày và số việc quá hạn; mặc định tắt, chọn giờ trong Cài đặt, đồng bộ giữa các máy. Ngày trống không gửi. Có test.
- **Nhắc đúng giờ trên Android:** hướng dẫn tắt tối ưu pin theo hãng máy, nút mở đúng trang cài đặt và nút Gửi thử. Chưa thử trên máy thật.
- **Nhắc khi đóng app (Web Push)** cho iPhone (iOS 16.4+, đã thêm vào MH chính) và trình duyệt máy tính, có nút Gửi thử. Cần đăng nhập. Đã áp lên máy chủ 14/12, chưa thử trên iPhone thật.
- **Bản web cho iPhone:** https://luma-calendar.expo.app, cài từ Safari; icon iPhone, vùng an toàn, bàn phím không che nút Lưu, mở được khi mất mạng ngay sau lần đầu. Chưa thử trên iPhone thật.
- **Nhắc quá hạn:** việc đã quá hạn (có bật nhắc) được nhắc lại lúc 9:00 mỗi sáng trong 7 ngày, theo giờ yên lặng. Có test.
- **Hoãn nhắc (Android/iOS):** thông báo có nút "Hoãn 10 phút" / "Hoãn 1 giờ"; bản hoãn không bị mất khi app lên lịch lại. Chưa thử trên máy thật. Web chưa có nút hoãn.
- **Giờ yên lặng cho nhắc việc** (Cài đặt → Thông báo, đồng bộ giữa các máy): nhắc rơi vào khoảng này (có thể qua nửa đêm, ví dụ 22:00–07:00) được dời đến lúc hết giờ yên lặng. Có test.
- Ô ngày ở lịch tháng ghi rõ cả hai lịch: "10/11 ········ 2/10 ÂL"; rê chuột vào ngày nào thì hai lịch Dương/Âm bên trái sáng ngày đó và phần tóm tắt đổi theo.
- **Nhắc việc (M4, phần lõi):** chọn nhắc (đúng giờ / 10 phút / 30 phút / 1 giờ / 1 ngày) cho sự kiện và công việc; lõi lên lịch thuần có test (bỏ qua việc đã xong/đã xóa, mở rộng sự kiện lặp, tối đa 60 thông báo); thông báo cục bộ trên Android/iOS (chạy offline), thông báo trình duyệt khi đang mở app trên web; mục Thông báo trong Cài đặt. Thêm `eas.json` để build APK.
- **Sao lưu tự động** mỗi ngày trên máy (giữ 7 bản), khôi phục hoặc tải về trong Cài đặt.
- **PWA:** cài như app (manifest, icon), mở được khi mất mạng (service worker, chỉ bật khi chạy trên tên miền thật).
- **Đồng bộ cài đặt** giữa các máy (tuần bắt đầu, giờ làm việc, kiểu giờ, mặc định xem…; ngôn ngữ, giao diện, múi giờ giữ riêng từng máy).
- **Lịch sử phiên bản** của sự kiện (từ máy chủ) kèm khôi phục, trong hộp chỉnh sửa khi đã đăng nhập.
- **Đăng ký lịch từ link ICS/webcal** (một chiều, tự cập nhật mỗi 6 giờ); Edge Function `ics-proxy` làm trung gian khi trình duyệt chặn CORS.
- Giao diện mặc định **Sáng** (không còn tối theo hệ thống); nút đổi nhanh Sáng/Tối ở thanh bên.
- Nhập lịch từ file .ics (Cài đặt → Dữ liệu): sự kiện cả ngày/có giờ/múi giờ, lặp lại, ngoại lệ, nhắc; nhập lại không trùng.
- **Giao diện thao tác mới:** mỗi việc là một nút (bấm để mở chi tiết); rê vào ngày hiện dấu + lớn giữa ô, bấm chỗ bất kỳ trong ô để tạo việc; rê vào việc hiện X xóa (có hộp xác nhận). Chi tiết mở dạng hộp pop-up giữa màn hình, không còn cột cố định bên phải.
- Cột trái: lịch Dương (trên) và Âm (dưới) cùng dạng bảng tháng, cùng chọn ngày, mỗi bảng có tóm tắt ngày đang chọn.
- Mục "Hôm nay" được thay bằng **Công việc sắp tới**: 3–5 việc gần nhất tính từ ngày đang xem.
- Khối chi tiết ngày ở cột trái: tab Dương lịch (thứ, ngày trong năm, tuần) và Âm lịch (ngày/tháng/năm âm, Can Chi ngày-tháng-năm, tháng đủ/thiếu), kèm lễ và lịch trong ngày.
- Nhập task bằng giọng nói (web): nói theo mẫu "Việc …, hạn …, ưu tiên …, danh mục …, nhắc trước …" → app điền sẵn để bạn lưu. Parser hiểu thêm "3 giờ chiều", "3 giờ rưỡi".
- M3: đồng bộ Supabase — schema + RLS đã áp dụng, engine đồng bộ + hợp nhất theo trường, đăng nhập bằng mã email trong Cài đặt.
- Giao diện mới: bảng màu ấm, dịu; ngày âm màu vàng đồng, tách khỏi ngày dương. Giờ làm việc mặc định 5h–23h.
- Nút **Xong việc** cho sự kiện (trong form sửa và dấu tick ở màn Hôm nay): sự kiện bị gạch ngang và mờ trên mọi chế độ xem; bấm lại để bỏ đánh dấu. Với sự kiện lặp, chỉ đánh dấu đúng lần đó.
- Ngày đang chọn được tô sáng (viền + nền) ở lưới Tháng, cột Tuần/3 ngày và lịch nhỏ; bấm ô ngày trống cũng chọn ngày đó.

### Đổi
- **Điện thoại (M7):** Lịch trình hiện tên sự kiện; hàng chọn chế độ xem đủ 6 mục; nút cảm ứng 40–44px; hộp thoại và tìm kiếm né bàn phím; chừa vùng an toàn; chịu chữ to. Còn lại: sự kiện trùng giờ bị hẹp ở Tuần / 3 ngày; xoay ngang dùng bố cục máy tính bảng.
- **Nhanh hơn khi nhiều dữ liệu (M9):** thử với 5.000 sự kiện, 500 chuỗi lặp, 1.000 công việc; chuyển tháng trên web từ khoảng 500 ms còn 100–130 ms trên máy bàn.

### Sửa
- Xuất .ics: chuỗi lặp tuần có ngày bắt đầu lệch thứ được xuất đúng.

## [0.2.0] – 2026-11-27 — M2 Lặp lại + Công việc + Hôm nay

### Thêm
- Sự kiện lặp lại (RFC 5545: ngày/tuần/tháng/năm, khoảng, kết thúc theo ngày/số lần) và lặp theo âm lịch (tháng/năm, quy tắc tháng nhuận & ngày 30).
- Sửa/kéo/xóa một lần lặp với phạm vi: chỉ lần này / lần này và các lần sau / tất cả.
- Công việc: Inbox, Hôm nay, Sắp tới, Tất cả, Đã hoàn thành, theo danh mục; ưu tiên, trạng thái, ngày bắt đầu/hạn chót/giờ hạn, dự kiến, tiến độ, danh sách kiểm, việc con, lặp lại, lịch sử hoàn thành, lên lịch làm (khối thời gian).
- Task có hạn hiện và kéo được trên lịch; tick hoàn thành trên lịch.
- Màn Hôm nay (sự kiện tiếp theo, lịch hôm nay, khoảng trống, việc hôm nay, ưu tiên cao, 7 ngày tới).
- Tạo nhanh bằng câu tiếng Việt (không dùng AI), xem trước dạng chip, xác nhận chỗ đoán.
- Tìm kiếm có dấu/không dấu (Ctrl+K, /).
- Sidebar điều hướng, thanh tab dưới cho điện thoại, phím 1/2/3.
- Sao lưu JSON schema 2 (kèm công việc), thùng rác có công việc.

### Sửa
- Phím tắt và hộp thoại có thể chạy hai lần khi chuyển màn.

## [0.1.0] – 2026-11-27 — M1 Calendar Core (web)

### Thêm
- Engine âm lịch Việt Nam (UTC+7, thuật toán Hồ Ngọc Đức), Can Chi, ngày lễ truyền thống & quốc gia; công cụ đổi ngày âm ↔ dương.
- Chế độ xem Ngày, 3 ngày, Tuần, Tháng, Lịch trình; mini calendar; vạch giờ hiện tại; tô vùng ngoài giờ làm việc.
- Tạo/sửa/xóa/nhân bản sự kiện; sự kiện cả ngày, nhiều ngày, qua đêm; màu theo lịch hoặc riêng; cảnh báo trùng giờ.
- Chuột: bấm/kéo để tạo, kéo để dời ngày giờ, kéo mép dưới để đổi thời lượng; kéo trong xem Tháng và dải "Cả ngày".
- Nhiều lịch: tạo, sửa, màu, icon, ẩn/hiện, chỉ hiện một lịch, sắp xếp, lịch mặc định, lưu trữ, xóa (vào thùng rác).
- Thùng rác (khôi phục / xóa vĩnh viễn có xác nhận), Hoàn tác (Ctrl+Z / toast).
- Cài đặt: ngôn ngữ VI/EN, sáng/tối, múi giờ, tuần bắt đầu, 12h/24h, giờ làm việc, ẩn cuối tuần, bật/tắt âm lịch & ngày lễ.
- Ô nhập ngày giờ hiểu "7h30", "19.30", "2 chiều", "25/11".
- Xuất/nhập JSON (không tạo bản trùng khi nhập lại).
- Phím tắt: C, T, D/X/W/M/A, J/K, ←/→, Ctrl+Z, Delete, Esc.
- Giao diện co giãn: desktop (sidebar + panel), tablet, điện thoại (drawer, nút tạo nổi, sheet).
