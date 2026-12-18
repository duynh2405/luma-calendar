# Design system

Nguồn: `src/ui/theme.ts`, `src/ui/primitives.tsx`.

## Nguyên tắc
Tối giản, mật độ thông tin vừa phải, một màu nhấn (chàm), nền kem ấm, đường kẻ mảnh, bo góc nhỏ ở khung (5–12px) và bo tròn hẳn ở viên sự kiện.
Không gradient, không emoji làm icon. Chiều sâu chỉ bằng bóng nhẹ hai tầng (`elevation()` ở `primitives.tsx`: hộp thoại, nút chính, ô đang chọn, sự kiện đang chọn).
Chuyển động chỉ trên web, 150 ms (`motion()`), tự tắt khi hệ thống bật "giảm chuyển động". Icon: Lucide, nét 1.75.

## Màu
Nguồn duy nhất: `src/ui/tokens.ts` (light/dark). `src/ui/tokens.test.ts` bắt buộc chữ chính ≥ 7:1, chữ phụ / âm lịch / ngày lễ ≥ 4.5:1 trên mọi nền (bg, surface, weekendTint, accentSoft, cellToday), ở cả hai chế độ.
Nhóm token: nền (`bg`, `surface`, `surfaceAlt`, `weekendTint`, `cellToday`), đường kẻ (`border`, `borderStrong`), chữ (`text`, `textMuted`, `textFaint`), nhấn (`accent`, `accentSoft`, `accentText`), trạng thái (`danger`, `warning`, `nowLine`), lịch (`holiday`, `lunar`), bóng (`shadow`, `shadowSm`, `shadowMd`).

16 màu lịch: `CALENDAR_COLORS` trong `src/data/store.ts`. Sự kiện: nền tô màu lịch ở độ trong 16% (dark 26%) + vạch trái 3px.

## Typography
Be Vietnam Pro 400/500/600/700. Cỡ: 11, 12, 14 (mặc định), 16, 20, 24. Số giờ dùng `tabular-nums`.

## Khoảng cách
4 · 8 · 12 · 16 · 24 · 32. Breakpoint: tablet 768, desktop 1100.

## Thành phần
Txt, Button (primary/secondary/ghost/danger, sm/md), IconButton, Field, Toggle, Segmented, Dialog,
HoverPressable, DateInput/TimeInput, EventBar, Toast.
Trạng thái: hover (web), pressed, selected (viền), disabled (opacity 0.45), ghost khi kéo.
