# Nội dung cửa hàng (bản nháp để Sếp duyệt) · 12/12/2026

Giới hạn Google Play: tên ≤ 30 ký tự, mô tả ngắn ≤ 80, mô tả đầy đủ ≤ 4000. Số ký tự bên dưới đã đếm.
**Nguyên tắc:** chỉ ghi tính năng đã có mã **và** đã qua kiểm thử (xem `docs/PROJECT_STATUS.md`). Phần chưa kiểm thử trên Android
(nhắc việc thật, đồng bộ, đăng nhập Google, xuất/nhập file) **không** được hứa ở đây; muốn thêm thì phải qua `docs/QA-MATRIX.md` trước.
Chưa có chính sách riêng tư công khai và đường xóa tài khoản: **chưa nộp lên Play được** (xem `PLAY-PLAN.md`, mục P2).

## Tiếng Việt

**Tên:** Luma Calendar — Lịch Việt

**Mô tả ngắn:** Lịch tháng có âm lịch, ghi việc nhanh bằng tiếng Việt, dùng được khi mất mạng.

**Mô tả đầy đủ:**

Luma Calendar là lịch cho người Việt: xem ngày dương và ngày âm cùng lúc, ghi việc nhanh và không bỏ sót ngày quan trọng.

LỊCH THÁNG LÀM TRANG ĐẦU
• Mở app là thấy lịch tháng, mỗi ô có ngày dương và ngày âm.
• Chạm một ngày để xem việc và sự kiện của ngày đó ngay bên dưới.
• Hiện Can Chi và các ngày lễ, ngày mùng một, rằm.

GHI VIỆC NHANH BẰNG TIẾNG VIỆT
• Gõ một câu như "họp nhóm thứ sáu 9h", app hiểu ngày giờ cho bạn kiểm tra trước khi lưu.
• Tìm kiếm không cần gõ dấu.

NHỚ ĐÚNG NGÀY ÂM
• Đặt giỗ, cúng rằm, sinh nhật âm lịch lặp lại hằng tháng hoặc hằng năm theo âm lịch.
• Sửa riêng một lần, các lần sau, hoặc cả chuỗi.

VIỆC CẦN LÀM
• Danh sách việc, việc con, danh sách kiểm, hạn và độ ưu tiên.
• Xếp việc vào lịch thành một khối giờ.

DÙNG KHI MẤT MẠNG
• Dữ liệu lưu ngay trên máy; không cần tài khoản để dùng.
• Xóa nhầm? Mọi thứ vào thùng rác và có thể hoàn tác.

Không quảng cáo. Không theo dõi.

## English

**Name:** Luma Vietnamese Calendar

**Short description:** Month calendar with lunar dates, fast Vietnamese quick-add, works offline.

**Full description:**

Luma Calendar is a calendar built for Vietnamese users: see solar and lunar dates side by side, capture tasks quickly, and never miss an important day.

MONTH VIEW FIRST
• The app opens on the month view; every cell shows the solar and the lunar day.
• Tap a day to see its events and tasks right below the calendar.
• Shows Can Chi, public holidays, and the 1st and 15th of each lunar month.

QUICK ADD IN VIETNAMESE
• Type a sentence such as "team meeting Friday 9am" (Vietnamese phrasing); the app reads the date and time and lets you check it before saving.
• Accent-insensitive search.

REMEMBER THE RIGHT LUNAR DAY
• Repeat memorials, full-moon offerings and lunar birthdays monthly or yearly by the lunar calendar.
• Edit one occurrence, this and following, or the whole series.

TASKS
• Task lists, subtasks, checklists, due dates and priority.
• Schedule a task onto the calendar as a time block.

WORKS OFFLINE
• Data is saved on your device; no account is needed to use it.
• Deleted something by mistake? Everything goes to the trash and can be undone.

No ads. No tracking.

## Còn phải chốt trước khi nộp
- Dòng "Không quảng cáo. Không theo dõi." đúng với bản hiện tại (không có telemetry); nhưng nếu bật đồng bộ thì dữ liệu lên Supabase: phải khớp mục Data safety.
- Nếu bản đầu có đăng nhập: thêm dòng "Đăng nhập Google để đồng bộ" **sau khi** qua ca T1–T7 trong QA-MATRIX.
- Ảnh chụp: dùng `demo-data.json` (xem README.md), bốn cảnh: tháng âm dương, thêm nhanh, lịch giỗ, việc hôm nay.
- Tên hiển thị "Lịch Việt" / "Vietnamese Calendar" là gợi ý, chưa tra trùng tên trên Play.
