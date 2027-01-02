# App COLREG 72

Trên máy của chủ app: đọc và làm theo `~/.claude/CLAUDE.md` trước, nếu có.

App tra cứu COLREG 72 offline (PWA, HTML/JS thuần), chạy tại https://lak-colreg72.github.io. Kho công khai: không ghi email, mật khẩu, khóa, link Google Sheet hay dữ liệu người dùng vào bất kỳ file nào.

## Trả lời
- Tiếng Việt, ý chính trước, cuối câu gợi ý bước tiếp theo. Thuật ngữ hàng hải giữ tiếng Anh kèm nghĩa Việt.
- Không chắc thì nói "Tôi không chắc". Không bịa số, ngày, link, trích dẫn.

## Sửa code
- Chỉ sửa đúng phần được yêu cầu, ít code nhất, theo cách viết sẵn có. Không thêm thư viện hay tính năng không ai hỏi. Chưa rõ thì hỏi trước.
- `main` là bản đang chạy: làm trên nhánh riêng, mở pull request, kiểm tra đạt thì tự merge rồi báo chủ app. Kiểm tra không đạt, có thể mất dữ liệu hay cần chủ app chọn thì dừng lại hỏi. Không force push, không viết lại lịch sử.
- Sửa file trong danh sách `FILES` của `sw.js` thì tăng `VERSION` (`sw.js`) và `APP_VER` (`index.html`) lên cùng một số, nếu không máy người dùng không nhận bản mới.
- Số phiên bản ở chân trang chỉ đổi khi chủ app yêu cầu.

## Trước khi mở pull request
- `node test.js` ra `OK`. App mở được khi mất mạng.
- Sửa giao diện: xem ở 320, 390, 600, 1366 px, chế độ đêm và bản in, không tràn ngang, không đè chữ.
- Nói rõ phần nào chưa thử được.

## Lưu ý từng file
- `rules.js`: tiếng Anh là bản chuẩn, không sửa câu chữ nếu không có văn bản IMO để đối chiếu.
- `figures.js`, `quiz.js`: hình SVG tự vẽ, không dùng hình có bản quyền. Giải thích trong `quiz.js` phải dẫn đúng khoản luật.
- `fish.js`: khuyến cáo của China MSA, không phải COLREG. Câu nào cũng phải có nguồn; ngày cấm đánh bắt ghi rõ năm.
- `privacy.html`: app ghi thêm hay bớt dữ liệu gì thì sửa trang này cho đúng.
- `status.json`: GitHub Actions ghi mỗi tuần, không sửa tay.
- `apps-script.gs`: bản sao. Sửa thì nhắc chủ app dán vào script.google.com và triển khai phiên bản mới, giữ nguyên link cũ.
- `NOTICE.md`: dùng mã hay hình của người khác thì ghi nguồn và giấy phép ở đây.
