# Sổ Sạch

Trang giới thiệu tĩnh cho kiểm tra sổ sách miễn phí và danh sách chờ dịch vụ làm sổ từ 01/03/2027. Không có bước build: HTML, CSS và một file `config.js`. Font Be Vietnam Pro tải từ Google Fonts.

Trang chạy tại https://vitungq.github.io/pelagram-ketoan/ (GitHub Pages, nhánh `main`, thư mục gốc).

## Đặt email liên hệ

Sửa một dòng trong `config.js`:

```js
const CONTACT_EMAIL = "[email sắp có]";
```

Khi giá trị chưa phải địa chỉ email, mọi khối liên hệ hiện dòng "Sắp mở đăng ký, để lại email khi có". Khi đã là email, các khối đó thành nút `mailto:` có sẵn tiêu đề thư.

## Kiểm tra trước khi đẩy

```
PLAYWRIGHT=~/.npm/_npx/e41f203b7505f1fb/node_modules/playwright node tools/check.cjs            # bản trong máy
PLAYWRIGHT=... node tools/check.cjs https://vitungq.github.io/pelagram-ketoan/ /tmp/shots               # bản đang chạy, kèm ảnh chụp
```

Script mở từng trang ở độ rộng 1280 và 390 px và báo lỗi khi có cuộn ngang, lỗi console, request hỏng, liên kết nội bộ hỏng, JSON-LD sai, thiếu title, description, canonical, og:image, hoặc title dài quá 65 ký tự, description quá 160 ký tự. Ở bản trong máy, script còn thử thay một email mẫu và kiểm tra các nút thành `mailto:`.

## Nguồn số liệu

Số liệu thuế lấy từ `ketoan/law.py` và `luong/law_vn.py` của repo `luong` (đối chiếu 14/12/2026). Điều gì repo đó ghi là chưa xác minh thì các bài ghi rõ "Chưa xác minh" hoặc bỏ ra. Báo cáo mẫu trên trang chủ là đầu ra thật của `ketoan` và `luong` trên bộ dữ liệu giả lập.

## Việc còn lại

- Đăng ký trang với Google Search Console (cần tài khoản của người vận hành) và gửi `sitemap.xml`.
- Đặt `CONTACT_EMAIL` khi có hộp thư.
