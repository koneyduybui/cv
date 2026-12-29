# Web CV

Trang CV tĩnh, hai ngôn ngữ, có cảnh 3D. Địa chỉ: https://koneyduybui.github.io/cv/

Không có bước build. File trong repo là file chạy thật. Sửa trên nhánh `main` thì GitHub Pages tự cập nhật, thường sau 1-2 phút.

## Thêm dự án trên web GitHub

1. Mở `projects.json` trong repo, bấm biểu tượng bút chì (Edit this file).
2. Sửa nội dung theo một trong hai trường hợp dưới đây.
3. Bấm **Commit changes**.
4. Chờ 1-2 phút, tải lại trang.

### Lần đầu (file đang là `[]`)

Xóa hết nội dung file, dán toàn bộ khối này vào rồi thay bằng nội dung thật:

```json
[
  {
    "name": "Tên dự án",
    "period": { "en": "March 2025 - June 2025", "vi": "03/2025 - 06/2025" },
    "description": {
      "en": "What you built and the result.",
      "vi": "Đã làm gì và kết quả ra sao."
    },
    "tech": ["Python", "Terraform"],
    "link": "https://github.com/ten-tai-khoan/ten-repo"
  }
]
```

### Từ dự án thứ hai

Giữ nguyên nội dung đang có. Tìm dấu `}` cuối cùng của file (ngay trước dấu `]`), gõ thêm dấu phẩy sau nó, rồi dán khối `{ ... }` của dự án mới. Không dán thêm dấu `[` hay `]`:

```json
  {
    "name": "Tên dự án thứ hai",
    "description": { "en": "Short description.", "vi": "Mô tả ngắn." }
  }
```

Kết quả phải có dạng:

```json
[
  { "name": "Dự án thứ nhất" },
  { "name": "Dự án thứ hai", "period": "2024" }
]
```

Trang hiện dự án theo đúng thứ tự trong file. Muốn dự án nào lên đầu thì đưa khối của nó lên trên.

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| `name` | Có | Thiếu tên thì dự án bị bỏ qua |
| `description` | Không | `en` và `vi`. Thiếu một bản thì trang dùng bản còn lại |
| `period` | Không | Chuỗi `"2025"` hoặc `{ "en": ..., "vi": ... }` |
| `tech` | Không | Danh sách chuỗi trong `[ ]` |
| `link` | Không | Phải bắt đầu bằng `https://` hoặc `http://`, khác thì bị ẩn |

Repo và trang đều công khai. Không ghi địa chỉ IP, sơ đồ mạng, cấu hình hay thông tin nội bộ của khách hàng.

## Thêm rồi mà không thấy mục Projects

Khi chưa có dự án hợp lệ, trang ẩn cả mục Projects lẫn link trên menu. Có dự án thì mục tự hiện. File sai cú pháp cũng bị coi là chưa có dự án, các phần khác của CV vẫn hiện bình thường. Lỗi hay gặp:

- Thừa dấu phẩy sau mục cuối: `"tech": ["Python"], }`. Bỏ dấu phẩy trước `}` hoặc `]`.
- Thiếu dấu phẩy giữa hai dự án: `} {` phải là `}, {`.
- Dùng ngoặc kép cong `“ ”` do chép từ Word hay Zalo. Phải là `"`.
- Mô tả có dấu `"` bên trong: viết `\"`.
- Xuống dòng trong mô tả: viết `\n`, không bấm Enter.
- Xóa mất dấu `[` đầu file hoặc `]` cuối file.

Kiểm tra nhanh: dán nội dung file vào https://jsonlint.com, trang này chỉ ra dòng sai.

## Hoàn tác

1. Mở `projects.json`, bấm **History**.
2. Chọn bản còn chạy tốt, bấm `...` rồi **View file**, chép toàn bộ nội dung.
3. Quay lại `projects.json` ở nhánh `main`, bấm bút chì, dán đè, **Commit changes**.

Muốn về trạng thái chưa có dự án (ẩn mục Projects): để nội dung file là `[]`.

## Gửi link đúng ngôn ngữ

- Tiếng Anh: https://koneyduybui.github.io/cv/?lang=en
- Tiếng Việt: https://koneyduybui.github.io/cv/?lang=vi

Nên gửi link có `?lang=`: nó được ưu tiên hơn lựa chọn đã lưu trên máy người nhận. Bấm VI trên trang thì địa chỉ tự có `?lang=vi`, chép là gửi được. Bấm EN thì địa chỉ không có tham số: người mở lần đầu thấy tiếng Anh, nhưng người từng chọn VI vẫn thấy tiếng Việt, nên hãy tự thêm `?lang=en`.

## Cập nhật CV

- **PDF:** vào thư mục `assets`, **Add file > Upload files**, tải lên file trùng đúng tên cũ:
  - `CV_BuiLeNgocDuy_2026.pdf` (tiếng Anh)
  - `CV_BuiLeNgocDuy_2026_VI.pdf` (tiếng Việt)
- **Nội dung trang:** sửa trong `index.html`. Mỗi câu có hai bản: `data-l="en"` và `data-l="vi"`. Sửa cả hai, và sửa PDF cho khớp.
- **Nhãn menu:** nav có hai bản trong `index.html` (`site-nav` cho máy tính, `site-menu` cho điện thoại). Sửa cả hai.
- **Hình khi chia sẻ link:** `assets/og.png` (1200x630) có ghi tên, chức danh và dòng chuyên môn. Đổi một trong ba thì phải làm lại hình này và sửa `og:image:alt` ở phần đầu `index.html`.
- **Tiêu đề tab và mô tả trang:** sửa ở `js/i18n.js`, bản tiếng Anh còn nằm ở phần đầu `index.html`.

## Chạy thử trên máy

Mở thẳng `index.html` bằng cách nhấp đúp sẽ không tải được dự án và cảnh 3D. Cần một web server:

```
cd cv
python -m http.server 8000
```

Mở http://localhost:8000, dừng bằng Ctrl+C.

Chạy test (cần Node.js 22 trở lên, không phải cài thêm gì):

```
npm test
```

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ nội dung CV, hai ngôn ngữ |
| `404.html` | Trang báo sai địa chỉ |
| `projects.json` | Danh sách dự án |
| `css/style.css` | Giao diện |
| `js/main.js` | Đổi ngôn ngữ, menu, thẻ dự án, khởi động cảnh 3D |
| `js/i18n.js`, `js/projects.js` | Logic thuần, có test |
| `js/scene.js`, `js/fit.js` | Cảnh 3D và cách căn camera (`fit.js` có test) |
| `js/avatar.js` | Nhân vật 3D đứng giữa băng chuyền (màu áo, tóc, kính ở đầu file) |
| `assets/` | PDF, font, hình tĩnh thay cho 3D, hình chia sẻ, biểu tượng tab |
| `vendor/` | Three.js 0.185.1 (giấy phép MIT) |

Font Barlow Semi Condensed và Be Vietnam Pro dùng giấy phép SIL OFL 1.1, bản đầy đủ nằm trong `assets/fonts/`.
