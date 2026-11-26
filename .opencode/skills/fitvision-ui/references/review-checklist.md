# Review checklist — 18 mục

Chấm **Pass / Fail** cho từng mục. Một mục Fail = chưa được báo xong.
Thực hiện sau khi `audit.mjs` sạch và trước khi commit/demo.

## A. Brand (4)

| # | Mục | Cách kiểm | Fail khi |
|---|---|---|---|
| 1 | Palette kem + gold | Nhìn ảnh 1440, so `tokens.md` | có tím/hồng/xanh lá tươi, gradient, glassmorphism |
| 2 | Vàng chỉ là điểm nhấn | Đếm vùng vàng trên màn hình | vàng làm nền lớn hoặc chữ vàng nhạt trên kem |
| 3 | Typography đúng cặp | `h1` dùng display, body Barlow | trộn font lạ, body < 12px |
| 4 | Radius/shadow nhất quán | So card, input, dialog | mỗi thành phần một bán kính/shadow khác nhau |

## B. Dữ liệu & nội dung (4)

| # | Mục | Cách kiểm | Fail khi |
|---|---|---|---|
| 5 | Không dữ liệu giả | Đọc tên, email, số tiền | `John Doe`, `Acme`, `99.9%`, `Lorem` |
| 6 | Định dạng Việt | Xem tiền/ngày/số | `$`, `MM/DD/YYYY`, `1,234.00` |
| 7 | Số liệu có bối cảnh | Đọc stat/summary | số trần, không đơn vị/kỳ so sánh |
| 8 | Copy đúng ngữ cảnh | Đọc tiêu đề, mô tả, empty state | câu marketing chung chung, lẫn tiếng Anh |

## C. Phân cấp & bố cục (4)

| # | Mục | Cách kiểm | Fail khi |
|---|---|---|---|
| 9 | Một điểm nhấn / trang | Nhìn 3 giây, mắt có điểm dừng | mọi thứ ngang nhau, 3 card giống hệt |
| 10 | Nhịp spacing | Đo section | padding đều tăm tắp, không có 24/32/48 |
| 11 | Bảng có phân cấp cột | Nhìn header + hàng | cột định danh không nổi hơn cột phụ |
| 12 | Không tràn ngang | Ảnh 390 | có scroll ngang cấp trang |

## D. Trạng thái & tương tác (3)

| # | Mục | Cách kiểm | Fail khi |
|---|---|---|---|
| 13 | Đủ 4 trạng thái | Mở trang, lọc rỗng, ngắt API | thiếu loading/empty/error |
| 14 | Dialog đúng chuẩn | Mở row dialog ở 390 | footer trôi, body không scroll, quá 8 field |
| 15 | Hành động nguy hiểm | Thử xoá/khoá/refund | không có AlertDialog xác nhận, hoặc nút chính là destructive |

## E. Accessibility (3)

| # | Mục | Cách kiểm | Fail khi |
|---|---|---|---|
| 16 | Tương phản | Kiểm chữ phụ, badge | vàng nhạt trên kem, xám < 4.5:1 |
| 17 | Bàn phím | Tab qua toolbar → bảng → dialog | mất focus ring, không đóng được Esc |
| 18 | Icon có nhãn | Kiểm icon-only button | không `aria-label`, emoji làm icon |

## Cách ghi kết quả

```
Trang: /admin/billing
1 Pass  2 Pass  3 Fail (body 11px ở cột phụ)  ...
Tổng: 15/18
3 việc nặng nhất:
  - ...
```

Chỉ sửa **3 việc nặng nhất** mỗi vòng, rồi chụp lại. Sửa dàn trải thường tạo regression thị giác.
