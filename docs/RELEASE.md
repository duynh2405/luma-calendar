# Phát hành bản test Android (EAS miễn phí)

## Một lần duy nhất (chủ sản phẩm làm, em không nhập mật khẩu)
```powershell
npx eas-cli login               # tài khoản Expo miễn phí
npx eas-cli init                # gắn dự án, ghi projectId vào app.json
npx eas-cli update:configure    # thêm updates.url vào app.json
npx eas-cli build -p android --profile preview   # ra link tải file APK, cài lên điện thoại
```

## Mỗi lần có bản mới
- **Chỉ đổi mã JS/giao diện/logic** (hầu hết mọi lần):
  `npx eas-cli update --channel preview --message "mô tả"` → điện thoại tự tải, hiện pop-up "Có phiên bản mới":
  **Cập nhật ngay** hoặc **Để sau** (thu nhỏ thành nút nhỏ). Không cần cài lại APK.
- **Đổi phần native** (thêm thư viện native, đổi quyền/icon/`app.json`) hoặc **đổi `version`** trong `app.json`:
  phải build APK mới (`eas build ...`) vì `runtimeVersion` theo `version`.

Phiên bản hiện ở góc phải dưới: `v0.2.0 · apk` (bản gốc trong APK) hoặc `v0.2.0 · a1b2c3` (bản cập nhật qua mạng).
Pop-up cập nhật chỉ chạy trên bản build (APK), không chạy trên web/dev.

## Trạng thái hiện tại (12/12/2026)
- Tài khoản Expo đã gắn (`projectId` trong `app.json`), kênh cập nhật `preview`.
- Biến `EXPO_PUBLIC_SUPABASE_URL` và `EXPO_PUBLIC_SUPABASE_KEY` (địa chỉ và khóa công khai) đã tạo trong môi trường `preview` của EAS, vì file `.env` không được đưa lên đám mây. Build mới tự có; lệnh `eas update` dùng `--environment preview`:
  `npx eas-cli update --channel preview --environment preview --message "mô tả"`
- Build APK: `npx eas-cli build -p android --profile preview` → link tải ở trang build trên expo.dev.

## Đăng nhập Google (cấu hình một lần, không có khóa bí mật trong repo)
1. Google Cloud: tạo dự án, màn hình đồng ý OAuth (External, Testing), OAuth client loại Web application với địa chỉ quay về `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Sign In / Providers → Google: bật, dán Client ID và Client Secret. **Client Secret chỉ nằm ở Supabase.**
3. Supabase → Authentication → URL Configuration → Redirect URLs: `lumacalendar://auth-callback` (Android) và địa chỉ web dùng để thử (ví dụ `http://localhost:8081`).
4. Thêm email người thử vào Test users (Google Auth Platform → Audience) khi app còn ở chế độ Testing (tối đa 100 người).

## Lưu ý vận hành
- Supabase gói miễn phí tự tạm dừng khi lâu không có truy cập: vào dashboard bấm **Resume project**, chờ vài phút.
- Xuất/nhập file (JSON, .ics) trên Android: có mã, chưa thử trên máy thật.

## Bản web và iPhone (EAS Hosting, miễn phí)
Địa chỉ chính: https://luma-calendar.expo.app
```powershell
npm run build:web
npx eas-cli@latest deploy
npx eas-cli@latest deploy:alias --prod --id=<mã bản vừa tạo>
```
Lệnh thứ hai cho địa chỉ xem thử; thử xong mới chạy lệnh thứ ba. Đừng dùng `deploy --prod`: ngày 14/12 nó báo xong nhưng địa chỉ chính vẫn là bản cũ. Luôn so dòng `BUILD` của `https://luma-calendar.expo.app/sw.js` với `dist/sw.js` (có thể trễ khoảng 10 giây). Không chạy `expo export` trần vì sẽ thiếu danh sách tệp offline. Khóa Supabase công khai lấy từ `.env` lúc build.
Một lần duy nhất: Supabase → Authentication → URL Configuration → Redirect URLs, thêm `https://luma-calendar.expo.app` (đúng địa chỉ app gửi lên, không có dấu / cuối).
Cài trên iPhone: mở địa chỉ bằng **Safari** → Chia sẻ → Thêm vào MH chính.

## Web Push (một lần cho mỗi dự án Supabase)
Đã làm cho dự án `luma-calendar` ngày 14/12/2026 qua trang quản trị; hàm `push` đã tắt "Verify JWT" (chủ sản phẩm duyệt) vì tự kiểm mã bí mật.
```powershell
npx supabase@latest login
npx supabase@latest db query --remote=<project-ref> -f supabase/migrations/20261214_0003_web_push.sql
npx supabase@latest db query --remote=<project-ref> -f supabase/tests/push.sql
npx supabase@latest functions deploy push --remote=<project-ref> --no-verify-jwt --use-api
```
Làm xong mới đưa bản web có nút "Bật nhắc khi đóng app" lên địa chỉ chính. Thử: Cài đặt → Thông báo → bật → Gửi thử → đóng app, chờ khoảng 1 phút.
