# Anti-slop: luật chống "cảm giác AI"

Mục tiêu không phải "đẹp hơn", mà là **bớt những dấu vết khiến người xem đoán ngay là máy làm**.
Mỗi luật có lý do và cách thay thế cụ thể trong codebase này.

## 12 luật

| # | Cấm | Vì sao | Thay bằng |
|---|---|---|---|
| 1 | `bg-gradient-to-*`, `from-purple-500`, `via-pink-500` | Dấu hiệu AI mạnh nhất; phá palette kem | nền phẳng `bg-card`, `bg-background`; nhấn bằng border/shadow |
| 2 | `purple/violet/fuchsia/indigo/pink` mọi shade | Ngoài brand, tạo cảm giác "template SaaS" | `--primary`, `--primary-strong`, `--accent` |
| 3 | `backdrop-blur` ngoài dialog overlay | Glassmorphism = trend 2021, giảm tương phản | `bg-card` + `border-border` + `shadow-md` |
| 4 | Emoji làm icon (🚀 ⚙️ 📊) | Font-dependent, lệch stroke, không theme được | `lucide-react`, `h-4 w-4`/`h-5 w-5`, stroke 2 |
| 5 | Hex trong `.tsx` (`text-[#e5b33a]`, `style={{color:'#...'}}`) | Bỏ qua token, lệch khi đổi theme | class semantic hoặc `var(--*)` |
| 6 | `text-primary` cho chữ trên nền sáng | Vàng `#e5b33a` trên kem ≈1.8:1, không đọc được | `text-primary-strong` (`#7f5e10`) |
| 7 | `text-gray-400`/`slate-400` trên nền sáng | Xám lạnh, lệch tông ấm, thường <4.5:1 | `text-muted-foreground` (`#6f675c`) |
| 8 | Body text `< 12px` (`text-[10px]`, `text-[11px]`) | Chữ nhỏ là mẹo "cho gọn" rất AI | `text-xs` (12px); nhãn chart được 11px nhưng phải có label khác |
| 9 | `transition-all` | Gây nhấp nháy layout, không kiểm soát | `transition-colors`, `transition-shadow`, `transition-[width]` |
| 10 | Mọi card `rounded-2xl` + `shadow-lg` + `p-6` | Không phân cấp, "đều đều" = vô hồn | card `rounded-2xl` + border, chỉ 1 shadow/trang |
| 11 | Hardcode tiếng Anh / `$` / `MM/DD/YYYY` | Lộ demo, sai ngữ cảnh Việt | `t()`, `formatCurrency`, `formatDate` |
| 12 | Dữ liệu giả (`John Doe`, `99.9%`, `Lorem ipsum`, `Acme`) | Người xem nhận ra ngay | dữ liệu thật từ API, hoặc empty state thật |

## "AI smell" phi kỹ thuật — soi khi xem ảnh

Những thứ audit tĩnh không bắt được, phải nhìn screenshot:

1. **Ba card đều nhau** ở đầu trang, nội dung na ná nhau.
2. **Hero căn giữa** với tiêu đề + subtitle + 2 CTA, dù là trang quản trị.
3. **Mọi section cùng padding**, không có nhịp to–nhỏ.
4. **Bảng không có điểm nhấn**: mọi cột cùng trọng số, không cột nào đậm hơn.
5. **Số liệu không có bối cảnh**: `1.250` mà không nói đơn vị, kỳ, hay so sánh.
6. **Copy chung chung**: "Elevate your…", "Seamless…", "Unlock…", "Tất cả trong một".
7. **Trạng thái giả**: badge luôn xanh, không có empty/error, không có loading thật.
8. **Icon cùng một style nhưng size lộn xộn** (16/20/24 xen kẽ không lý do).
9. **Dialog dài, mọi field cùng độ quan trọng**, không chia nhóm.
10. **Màu nhấn rải khắp nơi** thay vì dồn vào 1–2 điểm.

## Cách thay thế nhanh (cheat sheet)

```
bg-gradient-to-r from-purple-500 to-pink-500  →  bg-card border border-border
text-gray-400                                  →  text-muted-foreground
text-primary (chữ)                             →  text-primary-strong
rounded-[13px]                                 →  rounded-lg
shadow-xl shadow-2xl                           →  shadow-sm (card) / shadow-md (overlay)
transition-all                                 →  transition-colors
text-[11px]                                    →  text-xs
"$" + amount                                   →  formatCurrency(Number(amount))
new Date().toLocaleDateString()                →  formatDate(date)
"John Doe"                                     →  dữ liệu API hoặc AdminEmptyState
```

## Ngoại lệ được phép

- `bg-primary/12`, `text-success`, `border-destructive/30`: tint semantic, đúng hệ.
- `text-[11px]` cho nhãn trục chart **nếu** có tooltip/legend mang cùng thông tin.
- `bg-emerald-500/12 text-emerald-700` trong `admin-stat-card.tsx` là tone "positive" cố định — chấp nhận, nhưng không nhân rộng ra ngoài component đó.
- `style={{ width: ... }}` cho progress bar / chart: hợp lệ, không phải hardcode màu.
- `min-w-[520px]` cho chart: hợp lệ để giữ tỉ lệ đọc.

## Quy trình khi bị "trông AI"

1. Chụp ảnh 390/768/1440.
2. Đối chiếu 12 luật + 10 dấu hiệu.
3. Chọn **3 vấn đề nặng nhất**, không sửa 20 thứ cùng lúc.
4. Sửa, chụp lại, so sánh.
5. Nếu vẫn còn cảm giác AI, vấn đề thường nằm ở **nội dung** (dữ liệu/copy), không phải CSS.
