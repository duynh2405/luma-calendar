# Visual Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng chất lượng nhìn của toàn app bằng tinh chỉnh token và component dùng chung, không đổi bố cục/tính năng.

**Architecture:** Tách token màu thuần TS ra `src/ui/tokens.ts` (test được bằng Vitest, kiểm độ tương phản); thêm token đổ bóng; chỉnh `primitives.tsx`, `EventBar`, `MonthView`; thêm `EmptyState`.

**Tech Stack:** Expo / React Native (web + native), react-native-web, Vitest, lucide-react-native.

**Spec:** `docs/superpowers/specs/2026-12-18-visual-polish-design.md`

## Global Constraints

- Không gradient, không emoji làm icon, không thư viện mới, không telemetry.
- Mọi chuỗi UI qua `src/i18n/strings.ts` (vi + en).
- Không làm chậm máy yếu (`docs/HIEU-NANG.md`): không thêm re-render theo hover ở cấp lưới; chuyển động chỉ dùng thuộc tính style/transition web, 150–200 ms.
- `src/core` không import react-native. Không đổi bố cục, không đổi tên token đang dùng (chỉ đổi giá trị, thêm token mới).
- Kiểm trước khi báo xong: `npm test && npm run typecheck && npm run lint`.
- Không build web/APK, không push (chủ chưa bảo).

## Review Focus

- Chữ trên nền tint/`accentSoft`/`weekendTint` (ô chọn, ô ngoài tháng) vẫn đọc được: test tương phản cả ba nền.
- Chế độ tối: mọi token mới có cặp dark; bóng dark không "bẩn".
- Điện thoại hẹp (<600px, `compact`): ô tháng không tràn khi số ngày to hơn.
- Người bật "giảm chuyển động": không có transition (web `prefers-reduced-motion`).
- Tên sự kiện dài / nhiều sự kiện trong ô: vẫn cắt `numberOfLines={1}` và "+N" không đè lên viên sự kiện.

---

### Task 1: Tách token + chỉnh màu + test tương phản

**Files:**
- Create: `src/ui/tokens.ts`, `src/ui/contrast.ts`, `src/ui/__tests__/tokens.test.ts`
- Modify: `src/ui/theme.ts` (import `light`, `dark`, `Theme` từ `tokens.ts`; giữ nguyên các export hiện có)

**Interfaces:**
- Produces: `tokens.ts` export `light: Theme`, `dark: Theme`, `type Theme`; thêm vào `Theme`: `shadowSm: string`, `shadowMd: string` (màu bóng), `cellToday: string` (nền ô hôm nay), `weekendTint` giữ nguyên tên. `contrast.ts` export `contrastRatio(fgHex: string, bgHex: string): number` (WCAG 2.1).
- `theme.ts` tiếp tục export `useTheme`, `withAlpha`, `space`, `radius`, `font`, `text`, `BREAKPOINT`, `TOUCH` y như cũ.

- [ ] **Step 1: Viết test `tokens.test.ts`** — với `[light, dark]` và nền `bg`, `surface`, `weekendTint`, `accentSoft`: `contrastRatio(t.text, nền) >= 7`; `contrastRatio(t.textMuted, nền) >= 4.5`; `contrastRatio(t.lunar, nền) >= 4.5`; `contrastRatio(t.holiday, nền) >= 4.5`; `contrastRatio(t.accent, t.bg) >= 4.5`; `contrastRatio(t.accentText, t.accent) >= 4.5`. Thêm test `contrastRatio('#000000','#FFFFFF')` bằng 21 (làm tròn 2 chữ số).
- [ ] **Step 2: Chạy** `npx vitest run src/ui/__tests__/tokens.test.ts` — Expected: FAIL (module chưa có).
- [ ] **Step 3: Tạo `contrast.ts`** (công thức luminance WCAG) và **`tokens.ts`** (chuyển `light`/`dark` từ `theme.ts` sang, thêm 3 token mới; giá trị dark cho cặp mới).
- [ ] **Step 4: Chỉnh giá trị token** cho tới khi test qua: tối `textMuted`, `lunar`, `holiday` ở light cho đạt 4.5:1; giữ cùng tông ấm (kem/nâu/chàm). `accent` giữ họ chàm. `textFaint` không bị ràng buộc (chữ phụ/disabled).
- [ ] **Step 5: Sửa `theme.ts`** để import từ `tokens.ts`; chạy `npx vitest run src/ui` — Expected: PASS; chạy `npm run typecheck`.
- [ ] **Step 6: Commit** `style: pure color tokens with contrast tests`.

### Task 2: Chiều sâu và chuyển động ở component dùng chung

**Files:**
- Modify: `src/ui/primitives.tsx`, `src/features/calendar/shared.tsx` (`EventBar`)

**Interfaces:**
- Consumes: `shadowSm`, `shadowMd` từ Task 1.
- Produces: `elevation(t: Theme, level: 'sm' | 'md' | 'lg'): ViewStyle` export từ `primitives.tsx` (iOS: shadow*, Android: `elevation`, web: `boxShadow` hai tầng).

- [ ] **Step 1: Thêm `elevation()`** và dùng cho: `Dialog` (lg), `Segmented` ô đang chọn (sm), `Button` variant `primary` (sm).
- [ ] **Step 2: Chuyển động (chỉ web)** — thêm style web `transitionProperty: 'background-color, box-shadow, opacity, transform'`, `transitionDuration: '150ms'` vào `Button`, `Segmented` segment, `Toggle` thumb/track, `EventBar`; bọc bằng hàm `motion()` trả `{}` trên native và khi `matchMedia('(prefers-reduced-motion: reduce)')` đúng. Nhấn nút: `transform: [{ scale: 0.98 }]` khi `pressed`.
- [ ] **Step 3: `EventBar`** — bo tròn `radius.lg` (viên), tăng `height` 20 → 22 chỉ khi không `compact` (giữ `BAR_H` của MonthView khớp, xem Task 3), thêm `elevation(t,'sm')` khi `selected`.
- [ ] **Step 4: Kiểm** `npm run typecheck && npm run lint && npm test` — Expected: qua; mở web (`npm run web`), bấm nút, mở hộp thoại, kiểm bằng mắt hover/nhấn.
- [ ] **Step 5: Commit** `style: elevation and motion in shared components`.

### Task 3: Lưới tháng

**Files:**
- Modify: `src/features/calendar/MonthView.tsx`, `src/features/calendar/PhoneMonth.tsx` (chỉ nếu dùng chung hằng/format)

**Interfaces:**
- Consumes: `cellToday`, `weekendTint`, `holiday`, `lunar` (Task 1).

- [ ] **Step 1: Số ngày dương** `size="md"` (14), `weight="semibold"` (cả light/dark); `dateBadge` 22 → 26 px (`minWidth`/`height`/`borderRadius`), `CELL_HEADER_WIDE` 26 → 30. Chế độ `compact` giữ cỡ cũ (ô ~50dp).
- [ ] **Step 2: Âm lịch** `size="xs"`, `color="lunar"` (đã tăng tương phản ở Task 1); chữ "ÂL"/"LN" bỏ ở ô rộng nhỏ hơn 110px? — Không: giữ nguyên chuỗi, chỉ giảm độ đậm (`weight="regular"`).
- [ ] **Step 3: Nền ô** — ô hôm nay: `backgroundColor: t.cellToday` (nhẹ hơn `accentSoft` đang dùng cho ô chọn); ô chọn giữ `accentSoft` + vạch trên 2px; cột cuối tuần (khi trong tháng) dùng `weekendTint`; ngày lễ: số ngày màu `holiday`.
- [ ] **Step 2b: `BAR_H`** 22 → 24 để khớp `EventBar` mới; `maxLanes` tự tính lại.
- [ ] **Step 6: Kiểm** `npm test && npm run typecheck && npm run lint`; mở web rộng + thu cửa sổ <600px (chế độ `compact`) + chế độ tối: số ngày không tràn, "+N" không đè viên sự kiện, tên dài bị cắt một dòng.
- [ ] **Step 7: Commit** `style: month grid hierarchy and today cell`.

### Task 4: Trạng thái trống

**Files:**
- Create: `src/ui/EmptyState.tsx`
- Modify: `src/i18n/strings.ts` (vi + en), `src/features/calendar/AgendaView.tsx`, `src/features/upcoming/*` (màn "Công việc sắp tới")

**Interfaces:**
- Produces: `EmptyState({ icon: LucideIcon; title: string; hint?: string })`.
- Chuỗi mới: `emptyAgendaTitle`, `emptyAgendaHint`, `emptyUpcomingTitle`, `emptyUpcomingHint` (vi + en, có đủ ở cả hai bảng).

- [ ] **Step 1:** Tìm chỗ hiện đang trả về rỗng/dòng chữ trơn trong `AgendaView.tsx` và màn Upcoming (`grep -n "length === 0\|empty" `); thay bằng `EmptyState` (icon `CalendarDays`/`CheckCircle2`, nét 1.75, màu `textFaint`; tiêu đề `textMuted` semibold; gợi ý `textFaint`).
- [ ] **Step 2:** Kiểm test i18n hiện có (nếu có test so khóa vi/en): `npm test` — Expected: PASS; xem bằng mắt ở web với dữ liệu trống (tạo lịch mới trống).
- [ ] **Step 3: Commit** `feat: empty states for agenda and upcoming`.

### Task 5: Tài liệu, ảnh trước/sau, kiểm cuối

**Files:**
- Modify: `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATUS.md` (một dòng), `TRANG-THAI.md` (qua skill `ban-giao`)

- [ ] **Step 1:** Sửa `DESIGN_SYSTEM.md` cho khớp `tokens.ts` (bảng màu kem/chàm thật, token đổ bóng, quy ước chuyển động 150 ms, ghi chú "nhẹ chạm bóng hai tầng, vẫn không gradient").
- [ ] **Step 2:** Chụp ảnh sau ở Tháng (rộng, <600px, tối) và Tuần; so với ảnh trước (đã chụp ở bản web đang chạy). Đưa cho Sếp xem.
- [ ] **Step 3:** `npm test && npm run typecheck && npm run lint` — Expected: tất cả qua (≥313 test + test mới).
- [ ] **Step 4: Commit** `docs: design system matches tokens`; chạy skill `ban-giao`.
