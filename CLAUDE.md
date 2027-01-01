# App COLREG 72

Khi bắt đầu phiên, nếu có `~/.claude/CLAUDE.md` (làm trên máy tính của chủ app) thì đọc và làm theo. Phiên trên web không có file đó thì theo các quy tắc dưới đây.

App tra cứu COLREG 72 offline (PWA, HTML/JS thuần, không thư viện), chạy tại https://lak-colreg72.github.io. Kho này công khai: không ghi email, mật khẩu, khóa hay dữ liệu người dùng vào bất kỳ file nào.

## Cách trả lời
- Luôn bằng tiếng Việt, ý chính trước, chi tiết sau, cuối câu gợi ý bước tiếp theo.
- Giữ thuật ngữ hàng hải tiếng Anh kèm nghĩa tiếng Việt.
- Không chắc thì nói "Tôi không chắc". Không bịa số, ngày, link, trích dẫn.

## Đăng app
- Đưa vào nhánh `main` là app lên mạng ngay. Không tự push hay merge vào `main`: làm trên nhánh riêng, mở pull request, chủ app xem rồi tự merge.
- Sửa file nào mà app dùng (danh sách `FILES` trong `sw.js`) thì tăng cả `VERSION` trong `sw.js` lẫn `APP_VER` trong `index.html`, hai số phải giống nhau. Quên thì máy người dùng không nhận bản mới.
- Số "v1.0" ở chân trang chỉ đổi khi chủ app yêu cầu.

## Kiểm tra trước khi mở pull request
- Chạy `node test.js`, phải ra dòng `OK`.
- Sửa giao diện thì xem ở bề rộng 320, 390, 600 và 1366 px, cả chế độ đêm và khi in: không tràn ngang, không đè chữ.
- App phải mở được khi mất mạng.
- Nói rõ phần nào chưa thử được.

## Các file
- `rules.js`: nội dung luật, mỗi khoản có tiếng Anh và tiếng Việt. Tiếng Anh là bản chuẩn, không sửa câu chữ tiếng Anh nếu không có văn bản IMO để đối chiếu.
- `figures.js`: hình SVG tự vẽ. Không dùng hình có bản quyền.
- `quiz.js`: câu hỏi luyện tình huống, hình chuyển động SVG chạy theo đáp án đã chọn. Giải thích phải dẫn đúng khoản luật trong `rules.js`.
- `index.html`: giao diện, đăng nhập Google, nút Update, số người dùng và số lượt truy cập (chỉ chủ app thấy).
- `privacy.html`: chính sách quyền riêng tư và nút xóa dữ liệu. App ghi thêm hay bớt dữ liệu gì thì phải sửa trang này cho đúng.
- `status.json`: do GitHub Actions ghi mỗi tuần (`check_imo.py`), không sửa tay.
- `apps-script.gs`: chỉ là bản sao. Mã thật chạy ở script.google.com, sửa ở đây không có tác dụng cho tới khi chủ app dán mã và triển khai phiên bản mới (giữ nguyên link cũ). Sửa file này thì phải nhắc chủ app làm bước đó.

## Khi viết code
- Chỉ sửa đúng phần được yêu cầu, ít code nhất có thể, theo cách viết sẵn có. Không thêm thư viện hay tính năng không ai hỏi.
- Yêu cầu chưa rõ hoặc có nhiều cách hiểu thì hỏi trước khi làm.
