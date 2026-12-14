# Luma Calendar 0.2 → Google Play | 12/12/2026

Đề xuất để duyệt, chưa thay đổi ứng dụng. Phạm vi kiểm tra gồm mã nguồn, cấu hình, tài liệu, test tự động. Chưa chạy APK, kiểm tra Supabase đang triển khai hay truy cập Play Console. PROJECT_STATUS còn ghi M2 trong khi repo đã có sync, backup, nhắc và ICS. Dùng bằng chứng theo từng luồng để chốt phạm vi.

## Quyết định sản phẩm

Lời hứa của bản đầu là ghi nhanh bằng tiếng Việt, thấy việc cần làm và nhớ đúng ngày âm hoặc dương, kể cả khi mất mạng. Giữ lịch tháng làm trang mở đầu như src/app/index.tsx. Giữ bộ máy lịch, lặp, công việc và theme. Ưu tiên bản thử offline nếu đám mây chưa qua kiểm tra. Chỉ áp dụng cho bản mới có cấu hình tách biệt, không âm thầm tắt sync trên máy người dùng hiện hữu.

## P0 · Astra phụ trách thiết kế và kiểm chứng trước khi mở test

1. **Tách tài khoản.** src/sync/service.ts bind đổi meta nhưng snapshot vẫn đọc toàn bộ store. signOut không dọn store. src/core/sync/engine.ts dirty coi bản ghi chưa biết là mới. src/data/autobackup.ts dùng khóa chung theo ngày. Có đường gửi nhầm dữ liệu khi đổi tài khoản, chưa xác nhận trên dịch vụ thật.
   - Tách vùng lưu khách và từng userId, gồm dữ liệu, meta, backup, undo, tìm kiếm, lịch nhắc. Khi đổi phiên, khóa ghi, hủy timer, bỏ kết quả mạng phiên cũ, dỡ dữ liệu khỏi bộ nhớ rồi nạp vùng mới. Kiểm tra lỗi đăng xuất. Dữ liệu cũ chưa rõ chủ sở hữu giữ riêng, cho xem số lượng và xác nhận trước khi nhập. Không tự gộp.
   - Test với hai tài khoản giả và remote giả. A tạo việc offline, đăng xuất khi pull còn treo, B đăng nhập, trả kết quả A muộn, khởi động lại. B phải không thấy, không nhận nhắc, không khôi phục hay gửi bản ghi A. A vào lại vẫn đủ dữ liệu. Kiểm tra riêng quyền đọc lịch sử phiên bản và xóa trên môi trường thử.
2. **Lưu bền.** src/data/store.ts persist bỏ qua lô lỗi sau khi đặt storageError, lô thành công kế tiếp xóa cảnh báo. CalendarScreen đang giữ cảnh báo cục bộ. Lập hàng đợi có thứ tự, giữ lô chưa ghi để thử lại, chỉ báo đã lưu khi ghi xong. Phân biệt đã lưu trên máy với đã đồng bộ. Đặt cảnh báo ở AppShell. Tiêm lỗi ghi A rồi sửa B, thử lại và mở lại máy phải còn cả hai. Nếu chưa ghi được phải thấy cảnh báo ngay ở tab Việc. Chặn khởi tạo dữ liệu trống khi đọc lỗi.
3. **Nhắc đúng.** src/notifications/start.ts hẹn lại sau sửa và mỗi 10 phút, scheduler.ts hủy toàn bộ trừ hoãn rồi tạo lại tuần tự. Lỗi giữa chừng có thể bỏ sót. Dùng một tiến trình đối soát, gộp yêu cầu mới, so ID, thời điểm và nội dung, giữ mục không đổi, ghi nhận lỗi từng mục. Gắn hoãn với lần lặp và chủ sở hữu, hủy khi hoàn thành hoặc xóa. Chạm nhắc mở đúng lần lặp kể cả khi app chưa chạy. Kiểm tra quyền thông báo và khả năng báo đúng giờ riêng trên Android, giải thích giới hạn nếu bị từ chối.
   - Máy thật Pixel và ít nhất một Samsung hoặc Xiaomi. Thử màn hình khóa, tiết kiệm pin, reboot, đổi múi giờ, sửa sát giờ, hoãn rồi xóa, tắt quyền, nhiều lần lặp, nhiều ngày không mở app. Ghi giờ dự kiến và giờ thực tế, không chấp nhận mất hoặc trùng nhắc không giải thích được.
4. **Thoát dữ liệu.** src/data/file-io.ts ném not-supported-yet cả hai hàm. BackupPanel.download gọi trực tiếp. Bảy bản nội bộ cùng kho không bảo vệ khi mất máy. Ưu tiên xuất JSON và nhập thử trên máy sạch. Xem trước số thêm, cập nhật, bỏ qua, tạo điểm phục hồi trước gộp. Test file lỗi, hủy chọn, trùng ID, chuỗi có ngoại lệ, task con và tiếng Việt. Nhập lại lần hai không nhân đôi. Tạm ẩn ICS native đến khi qua test.

## P1 · Trải nghiệm đề xuất

Mở [bản thử](mobile-concept.html) trên điện thoại. Dữ liệu minh họa tháng 12, ngày âm minh họa qua Intl, khi triển khai dùng bộ lịch Việt Nam hiện có. Không cần ảnh nền trong vùng lịch.

- **Lịch** — MonthView hiện mở tạo khi bấm ô native nhưng bấm số ngày lại sang ngày. Dùng một hành vi chọn duy nhất, lịch trình bên dưới cập nhật tại chỗ. Chạm tiêu đề ngày để mở toàn ngày. Nút thêm kế thừa ngày chọn. Dùng vòng viền cho hôm nay, nền chàm cho ngày chọn, hiển thị ngày/tháng âm tại mùng một, tháng nhuận có nhãn. Trên màn hình thấp thu về tuần khi kéo danh sách lên. Có nút đổi tháng ngoài thao tác vuốt. Giữ tương tác chuột web.
- **Sắp tới** — UpcomingScreen hiện lấy 3 hoặc 5 mục từ ngày con trỏ trong 120 ngày. Tách Hôm nay cố định theo múi giờ khỏi chế độ xem từ ngày chọn. Đặt cuộc hẹn tiếp theo kèm thời gian còn lại lên đầu, việc quá hạn có nút dời, tiếp theo là việc hôm nay và ngày mai. Không để các việc cả ngày đẩy mất cuộc hẹn gần nhất. Đo thời gian mở với 5.000 việc và 100 chuỗi lặp trước khi tối ưu cửa sổ truy vấn.
- **Ghi nhanh** — một ô nhập với lựa chọn Việc, Sự kiện, Ghi chú. Thử “Gửi báo giá mai 9h”, hiển thị ngày giờ đã hiểu, cho sửa trước lưu. Ghi chú theo ngày không tự tạo hạn hay thông báo. Bản đầu dùng nội dung ghi chú của việc hoặc sự kiện nếu đủ, hoãn loại bản ghi độc lập đến khi có thiết kế tìm kiếm, sao lưu và sync tương ứng. Giữ nháp khi Back, thao tác hoàn tất có Hoàn tác. Không phụ thuộc hover hoặc vuốt để sửa và xóa.
- **Thị giác** — giữ Be Vietnam Pro, nền #FDFCFA, chữ #26231F, chàm #4A5BB5. Giảm đường kẻ, dùng khoảng cách 8/16/24, ngày chính 16, phụ 12, tiêu đề 22. Màu danh mục đi kèm tên hoặc biểu tượng. Kiểm tra tương phản chữ âm lịch, sáng/tối, TalkBack, cỡ chữ 150%, ngang 320/360/412 dp. Ô ngày dùng toàn chiều rộng cột, mục tiêu chạm 48 dp khi đủ chỗ. Kiểm tra bàn phím không che nút lưu.
- **Đo thử** — 5 người mới thực hiện xem lịch thứ sáu, thêm việc ngày mai, đặt giỗ âm hằng năm, sửa riêng một lần, tìm lại việc đã xóa. Mục tiêu ít nhất 4/5 tự hoàn thành mỗi luồng, không ai sửa nhầm cả chuỗi. Ghi quan sát thủ công, không thêm telemetry.

## P2 · Điều kiện đưa lên Google Play

- Nếu giữ tạo tài khoản qua OTP hoặc Google, chưa thấy luồng xóa trong repo. Cần đường yêu cầu trong app và trang web công khai, xác thực chủ tài khoản, xử lý bản ghi, lịch sử, bản sao, phiên cũ và thời hạn giữ lại. Kiểm tra đăng nhập lại không tái tải dữ liệu đã xóa. [Quy định xóa tài khoản](https://support.google.com/googleplay/android-developer/answer/13327111).
- Lập bảng dữ liệu thực tế theo bản build cho email, nội dung lịch, việc, lịch sử, URL feed, log dịch vụ. Đối chiếu chính sách riêng tư công khai trong app và Console với Data safety, cung cấp cách reviewer truy cập tính năng đăng nhập. [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469).
- eas.json có production AAB, preview APK. Chốt tên gói com.luma.calendar, khóa ký, versionCode, target API hiện hành và quyền trong manifest cuối. Thử nâng từ APK tương thích chữ ký hoặc bản cũ cùng track, thử cài sạch qua internal testing. Kiểm tra báo cáo pre-launch, crash, ANR và rollback OTA tương thích runtime. Không dùng OTA để thay đổi native.
- [Tài khoản cá nhân tạo sau 13/11/2023](https://support.google.com/googleplay/android-developer/answer/14151465) cần ít nhất 12 người tham gia closed test liên tục 14 ngày trước khi xin quyền production. Xác minh loại tài khoản. Chuẩn bị content rating, đối tượng, quảng cáo, liên hệ hỗ trợ. Phát hành theo đợt nếu Console hỗ trợ, dừng khi có lỗi mất dữ liệu hoặc nhắc sai.
- Hình ảnh sau khi khóa UI. Kiểm tra icon adaptive ở mặt nạ tròn và đơn sắc, thay dấu Expo còn trong public/icon-192.png. Hướng nhận diện đề xuất là tờ lịch chàm và trăng khuyết màu kem. Chụp máy thật với dữ liệu giả cho bốn cảnh tháng âm dương, thêm nhanh, lịch giỗ và việc hôm nay. Chỉ làm banner sau khi chốt nhận diện.

## Thứ tự giao việc

Astra xử lý P0 theo thứ tự cô lập phiên → lưu bền → nhắc → phục hồi, duyệt mẫu P1 trước khi đổi giao diện. Claude có thể làm ngay nhóm A bên dưới. Chỉ mở thử có sync khi qua kiểm tra tài khoản và quyền riêng tư. Hoãn widget, chia sẻ lịch, AI và giọng nói native đến sau bản ổn định.

### Phiếu giao Claude Sonnet 5.5

Đọc AGENTS.md và CLAUDE.md. Mỗi phiếu là một thay đổi nhỏ riêng. Không sửa schema, chính sách máy chủ, cấu hình ký hay phát hành.

- [ ] A1. Cập nhật PROJECT_STATUS và RELEASE theo repo, phân cột web, Android, đã có mã, đã kiểm thử. Giữ nguyên trạng thái duyệt của chủ sản phẩm.
- [ ] A2. Chuyển chuỗi viết trực tiếp ở BackupPanel và nhãn hoãn của scheduler sang vi/en. Kiểm tra sau đổi ngôn ngữ. Không thay thuật toán lập lịch.
- [ ] A3. Rà mọi nơi gọi file-io, ẩn thao tác chưa hỗ trợ trên native, xử lý lỗi download, giữ khôi phục nội bộ và web. Kiểm tra không còn nút bấm không phản hồi.
- [ ] A4. Soạn bảng QA theo các ca trên với cột máy, OS, build, bước, mong đợi, thực tế, bằng chứng. Chưa chạy thì để trống kết quả.
- [ ] B1 sau duyệt mẫu. Áp dụng khoảng cách, chữ và trạng thái rỗng dùng theme hiện có. Bổ sung nhãn đọc màn hình, nút thay hover, ảnh so sánh sáng tối. Không đổi logic ngày.
- [ ] B2 sau khóa UI. Chuẩn bị nội dung cửa hàng vi/en và bộ dữ liệu demo cục bộ cho ảnh chụp. Không ghi dữ liệu demo vào production, không hứa tính năng chưa qua test.

Mỗi phiếu báo file đổi, ca thủ công đã chạy, kết quả npm run lint, npm run typecheck, npm test và giới hạn còn lại.

## Bàn giao triển khai Astra · 12/12/2026

- Đã thay đổi mã ứng dụng. 226 test đạt, lint và typecheck sạch, Expo export Android và web thành công. Chưa ký AAB hoặc phát hành OTA. Không dùng bản OTA cũ để thử chuyển tài khoản.
- Claude giữ các phần A đã triển khai. Đã bật lại fileIoSupported riêng trên Android bằng expo-file-system cho JSON. Giữ nhập ICS chỉ trên web. B1 áp dụng lên PhoneMonth.tsx cho điện thoại và MonthView.tsx cho tablet, desktop. Không sửa thuật toán phân vùng hay đối soát thông báo khi làm giao diện.
- Đổi tài khoản tải lại ứng dụng, không tự nhập lịch khách. Kho cũ có sync:meta.userId thuộc về mã đó, nếu thiếu thì được xem là lịch khách. Cần thử nâng cấp từ máy từng dùng nhiều tài khoản. Không thể suy ra chủ từng bản ghi nếu dữ liệu đã bị trộn từ trước. Sao lưu trước khi thử. Phân vùng logic chưa mã hóa riêng từng tài khoản.
- Kiểm tra trên máy thật việc hoãn và chạm thông báo, quyền báo thức, chọn thư mục lưu JSON, nhập lại trên máy sạch, lỗi hết chỗ và mất mạng. Điểm sao lưu trước nhập dùng cơ chế gộp theo thời gian, không phải khôi phục nguyên trạng. Thử Hoàn tác ngay sau nhập.
- Còn thiếu luồng xóa tài khoản và trang web yêu cầu xóa, kiểm thử Supabase thật, rà quyền riêng tư, nhận diện cửa hàng, đo hiệu năng và kiểm thử giao diện. Chưa mở phát hành. Ghi chú độc lập, dời nhanh việc quá hạn và thu lịch theo tuần vẫn thuộc đề xuất P1.
