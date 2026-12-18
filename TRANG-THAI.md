# Trạng thái — LumaCalendar

<!-- Phiên nào bàn giao thì VIẾT ĐÈ phần Hiện tại, không chồng thêm mục mới. Repo này CÔNG KHAI: không ghi khóa, token, dữ liệu cá nhân. -->

## Hiện tại (cập nhật 18/12/2026, bởi Claude)

- Mục tiêu đang theo: ứng dụng lịch Expo/React Native (web + Android + iOS PWA) tiếng Việt, có lịch âm, không telemetry, không dịch vụ trả phí. Sếp duyệt từng mốc, AI không tự chuyển mốc.
- Vừa xong (18/12): đợt nâng chất lượng nhìn, 5 commit `8a55af2`..`7056397` trên `main`: token màu tách ra `src/ui/tokens.ts` (chữ phụ, âm lịch, ngày lễ ≥ 4.5:1, có test `src/ui/tokens.test.ts`); bóng hai tầng `elevation()` và chuyển động 150 ms `motion()` trong `src/ui/primitives.tsx`; sự kiện dạng viên bo tròn; lưới tháng (`MonthView.tsx`: số ngày to hơn, ô hôm nay `cellToday`, cuối tuần nhẹ, ngày lễ tô màu, chỉ hiện tên ngày lễ khi cửa sổ ≥ 1500px); `EmptyState` cho Lịch trình và Công việc sắp tới; `docs/DESIGN_SYSTEM.md` khớp mã. Thiết kế/kế hoạch: `docs/superpowers/specs/2026-12-18-visual-polish-design.md`, `docs/superpowers/plans/2026-12-18-visual-polish.md`.
- Đợt 2 (18/12): Tuần/Ngày/3 ngày (`TimeGridView.tsx`: cột hôm nay dùng `cellToday` nhạt hơn, khối sự kiện bo `radius.md`, bóng khi chọn/kéo, chuyển động) và thanh bên (`Sidebar.tsx`, `SavedViews.tsx`: tiêu đề nhóm chữ hoa nhỏ, hàng có chuyển động, đệm trái/phải). Đã xem bằng mắt cả chế độ tối (Tuần, Tháng, thanh bên).
- Đợt 3 (18/12): Dòng thời gian (cột hôm nay `cellToday`, thanh bo `radius.md`), Thời tiết (chip có chuyển động, thẻ hôm nay có bóng), công tắc Toggle (nút tròn có bóng). Màn Cài đặt đã xem, đã khá gọn nên không đổi bố cục.
- Đã kiểm 18/12 (sau commit EmptyState): `npm test` 326 test đạt (33 tệp), `npm run typecheck` và `npm run lint` không lỗi. Xem bằng mắt trên web cục bộ: lưới Tháng (cửa sổ rộng), hộp thoại, viên sự kiện, Lịch trình trống, giao diện điện thoại. CHƯA xem: Ngày/3 ngày bằng mắt, dự báo Thời tiết có dữ liệu thật, máy thật Android/iPhone, bản APK.
- Lệch kế hoạch: `EventBar` giữ cao 20px và `BAR_H` giữ 22 (đổi sẽ vỡ lưới Tuần/dải cả ngày ở `TimeGridView.tsx`); chỉ bo tròn hẳn.
- Đang dở / chưa kiểm: các mục máy thật của 0.5.0 (nhắc việc, widget, link mở app, kéo thả cảm ứng, đồng bộ, .ics, PWA iPhone) vẫn chưa thử. Bản web `luma-calendar.expo.app` đã đưa lên 18/12 có đợt giao diện này (BUILD `7940f2efba43`, deployment `p8p6m3lluc`); APK chưa build lại (đợt này chỉ JS, đẩy bằng `eas update` khi Sếp bảo). Các commit từ `b98094e` đến nay trên `main` CHƯA push. `CLAUDE.md` đang sửa dở (2 dòng, không phải của đợt này) và `TRANG-THAI.md` chưa commit.
- Chờ Sếp: xem giao diện mới (`npm run web`, mở `http://localhost:8081`), nói chỗ nào chưa ưng; cài APK thử máy thật theo `docs\BAN-GIAO-20261214.md`; bảo xuất web/push khi muốn; duyệt `docs\PLAY-PLAN.md`.
- Việc tiếp theo (theo thứ tự): 1. Nhận ý kiến về giao diện mới và chỉnh (các màn chính đã được chạm hết; còn các hộp thoại sửa sự kiện/lịch). 2. Nhận kết quả thử máy thật, sửa. 3. M7 chia sẻ lịch / giao việc: ĐỂ SAU, phải hỏi Sếp. 4. Google Play khi Sếp duyệt.
- Lệnh chạy và kiểm (từ `C:\LUMALab\apps\LumaCalendar`): `npm test`, `npm run typecheck`, `npm run lint`; chạy web `npm run web` (cổng 8081). Đưa web: `npm run build:web` rồi `eas deploy` (xem `docs\RELEASE.md`). APK đóng bằng EAS.
- Đừng vấp: repo công khai, không commit khóa/dữ liệu thật. Chỉ xuất web/APK và push khi Sếp bảo. Màu mới phải qua `tokens.test.ts`. Không dùng gradient/emoji làm icon. Chuỗi UI qua `src/i18n/strings.ts` (vi + en). Sự kiện trong trình duyệt thử cục bộ có 1 sự kiện thử "Họp nhóm thiết kế" ngày 18/12 (chỉ trong bộ nhớ trình duyệt, không ở repo). Thời gian: UTC ISO + `timeZone`; cả ngày `YYYY-MM-DD`, `end` exclusive.
- Đọc thêm khi cần: `docs\DESIGN_SYSTEM.md`, `docs\PROJECT_STATUS.md`, `docs\BAN-GIAO-20261214.md`, `docs\ROADMAP.md`, `CLAUDE.md`, `AGENTS.md`.

## Quyết định còn hiệu lực

- 14/12: bỏ M6 (quy trình sự kiện/media) (`docs\BAN-GIAO-20261214.md`).
- 14/12: M7 chia sẻ lịch / giao việc để sau, phải hỏi Sếp khi làm (`docs\BAN-GIAO-20261214.md`).
- 14/12: build APK một lần ở cuối mỗi đợt; số phiên bản tăng theo mốc (`docs\BAN-GIAO-20261214.md`).
- 14/12: chỉ xuất web/APK và push khi Sếp bảo (`docs\BAN-GIAO-20261214.md`).
- 14/12: việc thi công giao phiên phụ Sonnet, Opus chia và soát (`docs\BAN-GIAO-20261214.md`).

<!-- LICH-SU -->
## Lịch sử (không nạp tự động; chỉ tra khi cần)

### Bản Hiện tại cũ (14/12/2026)

- Mục tiêu đang theo: ứng dụng lịch Expo/React Native (web + Android + iOS PWA) tiếng Việt, có lịch âm, không telemetry, không dịch vụ trả phí. Sếp duyệt từng mốc, AI không tự chuyển mốc.
- Vừa xong: bản 0.5.0 (nhắc việc + web push, PWA, dòng thời gian, chế độ xem đã lưu, Ctrl+K, xuất/nhập .ics, link mở app, widget Android, bố cục điện thoại, tối ưu tốc độ). Hết M5, M7 (mobile), M8, M9. Web: https://luma-calendar.expo.app (BUILD `7940f2efba43`). APK 0.5.0: EAS build `16160a25`. Đã kiểm 14/12: `npm test` ra 313 test đạt (32 tệp). Typecheck/lint/Doctor chạy ngày 14/12 theo bàn giao, chưa chạy lại.
- Đang dở / chưa kiểm: Sếp chưa thử máy thật (nhãn v0.5.0, nhắc việc tắt màn hình, widget, link mở app, kéo thả cảm ứng, đồng bộ, .ics, PWA iPhone). Còn biết: tuần/3 ngày với sự kiện trùng giờ hẹp; dòng thời gian trên máy chậm 0,3-0,5 s (chưa đạt <150 ms); điện thoại xoay ngang dùng bố cục máy bảng. Các commit `b98094e` đến `de21a2e` trên `main` CHƯA push.
- Chờ Sếp: cài APK và thử máy thật theo 6 mục ở `docs\BAN-GIAO-20261214.md`; bảo push khi muốn; duyệt kế hoạch Google Play `docs\PLAY-PLAN.md`.
- Việc tiếp theo (theo thứ tự): 1. Nhận kết quả thử máy thật, sửa. 2. M7 chia sẻ lịch / giao việc: ĐỂ SAU, đụng bảo mật và dữ liệu Supabase, phải hỏi Sếp trước. 3. Đưa lên Google Play khi Sếp duyệt.
- Lệnh chạy và kiểm (từ `D:\DUY.LUMA\LUMALab\apps\LumaCalendar`): `npm test` (~10 giây), `npm run typecheck`, `npm run lint`; chạy web `npm run web` (hoặc `npx expo start --web`). Đưa web: `npm run build:web` rồi `eas deploy`, thử, `eas deploy:alias --prod --id=…`, so dòng BUILD ở `https://luma-calendar.expo.app/sw.js` (xem `docs\RELEASE.md`). APK đóng bằng EAS (máy chưa có Android SDK, Java chỉ bản 8).
- Đừng vấp: repo công khai, không commit khóa/dữ liệu thật. Chỉ xuất web/APK và push khi Sếp bảo. Build APK một lần ở cuối mỗi đợt; số phiên bản tăng theo mốc (`package.json`). Expo đổi liên tục: xem docs đúng bản trước khi sửa API (`AGENTS.md`). Thời gian: sự kiện có giờ lưu UTC ISO + `timeZone`, cả ngày lưu `YYYY-MM-DD`, `end` exclusive; mọi chuỗi qua `src/i18n/strings.ts` (vi + en); xóa là soft delete; `src/core` thuần TypeScript, có test Vitest. Prebuild Android thử làm trong bản sao tạm, đặt liên kết `node_modules` ở thư mục cha.
- Đọc thêm khi cần: `docs\BAN-GIAO-20261214.md`, `docs\PROJECT_STATUS.md`, `docs\ROADMAP.md`, `docs\DECISIONS.md`, `docs\RELEASE.md`, `CLAUDE.md`, `AGENTS.md`.


- 14/12/2026: tạo tệp này từ `docs\BAN-GIAO-20261214.md`, `CLAUDE.md`, git log và một lần chạy `npm test`. Chưa commit (repo công khai, chờ Sếp duyệt).
