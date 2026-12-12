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
