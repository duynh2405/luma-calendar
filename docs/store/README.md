# Dữ liệu demo cho ảnh chụp cửa hàng

`demo-data.json` là một file sao lưu Luma Calendar (schema 2) toàn dữ liệu giả: 3 lịch, 9 sự kiện, 6 việc, ngày "hôm nay" là **12/12/2026**
(có giỗ và rằm lặp theo âm lịch, việc quá hạn, việc có danh sách kiểm). Sinh bằng `src/core/demo/demo.ts`, không có dữ liệu thật.

## Dùng thế nào (chỉ trên môi trường sạch)
1. Mở bản web (hoặc emulator) bằng **hồ sơ trình duyệt mới / máy ảo mới**, **chưa đăng nhập tài khoản nào**.
2. Cài đặt → Dữ liệu → Nhập JSON → chọn `demo-data.json`. (Android chưa có nhập file; chụp trên web khổ điện thoại hoặc dùng web trên emulator.)
3. Chụp xong, xóa dữ liệu trình duyệt của hồ sơ đó.

**Không** nhập vào máy đang dùng thật và **không** nhập khi đã đăng nhập: dữ liệu sẽ đồng bộ lên tài khoản. App không tự nạp file này ở bất kỳ đâu.

## Tạo lại (đổi ngày "hôm nay")
Sửa hằng `TODAY` trong `src/core/demo/demo.test.ts`, rồi:
```powershell
$env:WRITE_DEMO='1'; npx vitest run src/core/demo; Remove-Item Env:WRITE_DEMO
```
Ngày của giỗ và rằm được kiểm bằng test: nếu đổi `TODAY` thì phải chỉnh lại độ lệch ngày (hiện +11) cho đúng rằm âm lịch, test sẽ báo nếu sai.

Nội dung mô tả cửa hàng: `LISTING.md`.
