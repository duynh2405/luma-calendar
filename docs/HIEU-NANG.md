# Hiệu năng khi có nhiều dữ liệu (đo 14/12/2026)

## Kết luận
- Với 5.000 sự kiện trong 2 năm + 500 chuỗi lặp + 1.000 công việc, phần tính toán lõi trước đây mất tới ~290 ms cho một màn, nay dưới 60 ms trên máy bàn.
- Trên bản web, chuyển tháng giảm từ ~500 ms còn ~100–130 ms (điện thoại giả lập: 40–65 ms; 230–330 ms nếu CPU chậm 4 lần).
- Còn chậm: **dòng thời gian** (~370 ms; ~3 giây khi CPU chậm 4 lần) và **xem tuần** khi CPU chậm (~1,2 giây). Đây là chi phí vẽ giao diện, chưa sửa (xem Đề xuất).

Dữ liệu thử này nặng hơn nhiều so với dùng thật (khoảng 30 mục mỗi ngày).

## Máy đo
i5-12600K (16 luồng), 32 GB, Windows 11, Node 24.16, Chrome 158 headless. Lúc đo có các phiên làm việc khác chạy song song nên số dao động khoảng ±30%. **Chưa đo trên điện thoại thật**; "CPU chậm 4 lần" là giả lập của Chrome, chỉ để ước lượng. Trên Android (Hermes), `Intl` thường chậm hơn trình duyệt máy bàn nên phần sửa múi giờ có thể lợi hơn, nhưng chưa kiểm.

## Hàm lõi (Vitest, giá trị giữa của 9 lần, ms)
| Việc | Trước | Sau |
|---|---|---|
| Mở rộng lặp: lưới tháng (42 ngày) | 119 | 19 |
| Mở rộng lặp: 1 tuần | 32 | 8 |
| Mở rộng lặp: 120 ngày (màn Sắp tới) | 291 | 43 |
| Xếp thanh cho lưới tháng (6 hàng) | 182 | 27 |
| Gom theo ngày (tháng trên điện thoại) | 32 | 5 |
| Tuần: mở rộng + xếp cột | 44 | 9 |
| Dòng thời gian 3 tháng | 290 | 58 |
| Trùng giờ 30 ngày tới | 92 | 18 |
| Trùng giờ của một sự kiện lặp đang soạn | 151 | 41 |
| Tìm kiếm, mỗi phím | 55 | 14 |
| Lên kế hoạch nhắc việc | 86 | 19 |
| Tóm tắt buổi sáng | 38 | 10 |
| Dữ liệu widget | 63 | 14 |
| Phân nhóm công việc | <1 | <1 |

## Bản web (localhost, không đăng nhập, ms từ lúc bấm đến lúc vẽ xong)
"Trước" ở bảng này đã có các tối ưu hàm lõi, chỉ chưa có phần nhớ danh sách (`store.ts`), nên chênh lệch so với bản gốc còn lớn hơn.

| Thao tác (cửa sổ 1280×800) | Trước | Sau | Sau, CPU chậm 4 lần |
|---|---|---|---|
| Sang tháng sau / trước | 520 / 493 | 126 / 97 | 816 / 413 |
| Mở xem tuần | 1.295 | 173 | 1.367 |
| Sang tuần sau | 307 | 166 | 1.215 |
| Mở / chuyển dòng thời gian | 491 / 518 | 370 / 370 | 2.830 / 3.509 |
| Gõ tìm kiếm (phím đầu / các phím sau) | 126 / ~36 | 111 / ~37 | 629 / ~155 |
| Mở app đến lúc thấy sự kiện | 1.740 | ~1.000–1.100 | 2.960 |

Cỡ điện thoại 390×844 (lịch tháng): sang tháng sau 63, tháng trước 39; CPU chậm 4 lần: 332 và 228.

## Đã tối ưu
Hành vi không đổi; test cũ qua.

| Tệp | Thay đổi |
|---|---|
| `src/core/time/zone.ts` | Nhớ độ lệch múi giờ theo từng khoảng 15 phút thay vì hỏi `Intl` mỗi lần. Khoảng nào có đổi múi giờ bên trong (vài nơi đổi lúc 00:01) thì không nhớ; trước 1973 luôn hỏi `Intl`. |
| `src/core/lunar/lunar.ts` | Nhớ ngày sóc, tháng 11 âm và vị trí tháng nhuận (lặp âm lịch tính lại hàng nghìn lần). |
| `src/core/recurrence/expand.ts` | Đọc giờ và thời lượng của sự kiện gốc một lần cho cả chuỗi; bớt một lần sao chép mỗi lần lặp. |
| `src/core/text/normalize.ts` | Mỗi ký tự chỉ bỏ dấu một lần rồi nhớ. |
| `src/data/store.ts` | `visibleEvents` / `visibleTasks` nhớ kết quả: trước đây mỗi ô việc trên màn hình tự lọc lại toàn bộ dữ liệu. Nơi dùng chỉ được đọc mảng trả về. |

Test thêm: `src/core/demo/perf.test.ts` (ngưỡng 3.000 ms mỗi việc, chỉ bắt chậm bất thường), kiểm độ lệch múi giờ so với `Intl` quanh các mốc đổi giờ (`time.test.ts`), kiểm danh sách được dùng lại (`store.test.ts`).

## Đề xuất cho giao diện (thuộc `src/features`)
*Cuối ngày 14/12 các mục 1–3 đang được làm ở một phiên khác; số đo phía trên chưa tính phần đó và chưa đo lại.*

1. **Dòng thời gian** tạo khoảng 8.700 phần tử. Chỉ vẽ phần đang nhìn thấy, và giới hạn số hàng mỗi lịch kèm "+N".
2. **Xem tuần:** dải "Cả ngày" không giới hạn số hàng. Hiện tối đa vài hàng rồi "+N".
3. **Tìm kiếm:** dùng `useDeferredValue` để gõ không khựng; cắt còn 40 kết quả **trước** khi định dạng ngày giờ (hiện định dạng mọi kết quả khớp rồi mới cắt).
4. **`EventBar`** tự đăng ký đọc dữ liệu ở từng ô; truyền lịch và múi giờ từ màn cha xuống sẽ nhẹ hơn.

## Chạy lại
Số đo hàm lõi:
```powershell
$env:LUMA_PERF='1'; npx vitest run src/core/demo/perf.test.ts
```
Tạo file dữ liệu lớn để thử tay:
```powershell
$env:LUMA_BIG_JSON="$env:TEMP\luma-big.json"; npx vitest run src/core/demo/perf.test.ts
```
Sau đó mở bản web ở localhost bằng **cửa sổ ẩn danh, không đăng nhập**, vào Cài đặt → Dữ liệu → Nhập dữ liệu (JSON). Không nhập vào hồ sơ đang dùng thật.

Muốn chắc chắn không nối tới máy chủ thật khi build thử:
```powershell
$env:EXPO_PUBLIC_SUPABASE_URL=''; $env:EXPO_PUBLIC_SUPABASE_KEY=''; npx expo export --platform web --output-dir "$env:TEMP\luma-perf-dist"
```
Kịch bản bấm tự động bằng Chrome headless chỉ dùng tạm, không lưu trong dự án. Khi chạy song song nhiều phiên, dùng `--remote-debugging-port=0` để không giành cổng của nhau.

Sau khi thử, xóa biến môi trường hoặc mở cửa sổ PowerShell mới.
