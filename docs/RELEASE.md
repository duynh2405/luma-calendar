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
- Chưa có xuất/nhập file trên Android: nút bị ẩn, dùng bản web.
