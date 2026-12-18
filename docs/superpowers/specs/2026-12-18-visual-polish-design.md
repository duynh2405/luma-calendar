# Nâng cấp chất lượng giao diện (visual polish)

**Ý định:** app trông đủ tin cậy, dễ chịu khi dùng hằng ngày và khi đưa lên Google Play. Hiện nhìn còn phẳng, giống bản nháp.

**Mục tiêu:** tinh chỉnh toàn app qua token (`src/ui/theme.ts`) và component dùng chung (`src/ui/primitives.tsx`) để mọi màn đẹp lên cùng lúc.
**Không làm:** đổi bố cục, thêm tính năng, thêm thư viện trả phí, gradient, emoji làm icon, telemetry.
**Ràng buộc:** không làm chậm máy yếu (xem `docs/HIEU-NANG.md`); chuỗi UI qua `src/i18n/strings.ts`; không xuất bản/push khi chủ chưa bảo.

## Hướng đã chọn (Sếp duyệt 18/12/2026)
Một đợt chạm tinh chỉnh, không đổi bố cục:
1. Màu: tăng tương phản chữ phụ và số âm lịch; ô "hôm nay" nổi hơn; màu sự kiện bão hòa hơn một chút.
2. Chiều sâu: bóng nhẹ hai tầng cho hộp thoại, bảng nổi, thẻ sự kiện; đường kẻ mảnh giữ nguyên.
3. Lưới tháng: số dương to hơn, âm lịch nhỏ nhẹ hơn; phân biệt cuối tuần và ngày lễ; sự kiện dạng viên bo tròn.
4. Chuyển động: hover, nhấn, mở hộp thoại 150–200 ms (nhẹ, bỏ qua khi người dùng bật giảm chuyển động).
5. Trạng thái trống: dòng hướng dẫn kèm icon.

## Các hướng đã cân nhắc
- Đổi toàn bộ bảng màu/phong cách: rủi ro cao, lệch quyết định thiết kế cũ.
- Thiết kế lại bố cục từng màn: tốn công, ngoài phạm vi.
- Chạm tinh chỉnh qua token (chọn): rẻ, an toàn, phủ toàn app.

## Kiểm
Ảnh trước/sau ở Tháng, Tuần, cỡ điện thoại; `npm test && npm run typecheck && npm run lint`; sửa `docs/DESIGN_SYSTEM.md` cho khớp mã.
