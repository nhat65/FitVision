# FitVision tokens

Nguồn chân lý: `apps/web/app/globals.css`. Nếu token đổi ở đó, cập nhật file này.

## Màu

| Token | Hex | Dùng cho | Không dùng cho |
|---|---|---|---|
| `--paper` / `--background` | `#f4eee2` | nền trang | chữ |
| `--card` | `#fbf7ee` | mặt card, dialog, popover | nền toàn trang |
| `--ink` / `--foreground` | `#1f1812` | chữ chính | nền lớn |
| `--muted` | `#ece4d2` | nền phụ, skeleton, chip | chữ |
| `--muted-foreground` | `#6f675c` | chữ phụ, label, meta (≈4.9:1 trên card) | tiêu đề |
| `--primary` / `--gold` | `#e5b33a` | nền CTA, icon tile, highlight, chart | **chữ trên nền sáng** (≈1.8:1) |
| `--primary-strong` | `#7f5e10` | chữ/link/icon vàng trên nền sáng | nền lớn |
| `--secondary` | `#ebe2cd` | nền chip, hover nhẹ | chữ chính |
| `--border` | `#dcd4c5` | viền, divider | chữ |
| `--success` | `#3f7d3a` | trạng thái active/completed | nền lớn |
| `--warning` | `#a16207` | paused, cảnh báo | chữ trên nền tối |
| `--destructive` | `#b3261e` | lỗi, xoá, refunded | nền CTA chính |
| `--info` | `#2f6690` | thông tin trung tính | CTA |
| `--stage` | `#17120e` | khối tối tương phản (landing) | admin |

Chart: `--chart-1..5` = `#7f5e10`, `#e5b33a`, `#b0895a`, `#2b231b`, `#a8672f`.

Quy tắc:
- Vàng là **điểm nhấn**, không phải màu nền diện rộng. Một màn hình admin tối đa ~10% diện tích vàng.
- Chữ vàng chỉ dùng `text-primary-strong`. `bg-primary` phải đi với `text-primary-foreground` (`#17120e`).
- Màu trạng thái luôn đi cặp `bg-*/15 + text-*` (ví dụ `bg-success/15 text-success`), không dùng màu tươi đặc.

## Typography

| Vai trò | Token | Ghi chú |
|---|---|---|
| Sans | `font-sans` → Barlow | toàn bộ UI |
| Display | `font-display` → Barlow Condensed | `h1/h2/h3`, số liệu lớn, tên chương trình |
| Mono | `font-mono` | ID, mã giao dịch, payload — không dùng cho đoạn văn |

Thang chữ đang dùng:

| Class | px | Dùng cho |
|---|---|---|
| `text-xs` | 12 | meta, timestamp, helper |
| `text-sm` | 14 | body, label, ô bảng |
| `text-base` | 16 | body chính, mô tả |
| `text-lg` | 18 | tiêu đề dialog |
| `text-2xl` | 24 | số liệu stat |
| `text-3xl` | 30 | h1 desktop, số liệu lớn |

Không dùng `text-[10px]`, `text-[11px]` cho nội dung cần đọc. Nếu buộc phải nhỏ hơn 12px (nhãn trục chart), phải có độ tương phản đủ và không mang thông tin duy nhất.

## Spacing

Scale: `1`(4) `2`(8) `3`(12) `4`(16) `6`(24) `8`(32) `12`(48).

- Trong card: `p-4` hoặc `p-5`.
- Giữa các section: `space-y-6` hoặc `mb-6`.
- Gap toolbar: `gap-2` / `gap-3`.
- Chiều cao control: input/button `h-9` hoặc `h-10`; icon button `h-8 w-8` (bảng), `h-10 w-10` (header).

Không trộn `gap-2.5`, `p-3.5`, `mt-5.5` — không có trong hệ.

## Radius

`--radius: 0.85rem` → `rounded-sm` ≈10px, `rounded-md` ≈12px, `rounded-lg` ≈14px, `rounded-xl` ≈18px, `rounded-2xl` ≈24px.

- Control (input, button, select): `rounded-md` / `rounded-lg`.
- Card, panel, summary bar: `rounded-2xl`.
- Chip, badge, avatar: `rounded-full`.
- Không `rounded-[13px]` hay giá trị lẻ.

## Elevation

| Token | Dùng cho |
|---|---|
| `shadow-xs` | input, chip |
| `shadow-sm` | card phẳng, summary bar |
| `shadow-md` | dropdown, popover, dialog |
| `shadow-lg` | chỉ 1 phần tử nổi bật / trang |
| `shadow-glow` | CTA vàng ở landing, **không** dùng admin |

Card admin mặc định **không shadow** hoặc `shadow-sm`, dựa vào border để phân tách. Tránh mỗi card một shadow.

## Motion

Có sẵn `animate-fade-up`, `animate-fade-in`, `animate-float`, `animate-pulse-soft`.
Duration chuẩn: 150ms (hover), 250ms (mở dialog), 400–550ms (vào trang).
Luôn tôn trọng `prefers-reduced-motion` (đã xử lý global). Không `transition-all`; dùng `transition-colors`, `transition-shadow`, `transition-[width]`.

## Format dữ liệu

Dùng helper trong `apps/web/lib/format.ts`, không tự viết:

| Loại | Helper | Kết quả |
|---|---|---|
| Tiền | `formatCurrency` | `1.250.000 ₫` |
| Số | `formatNumber` | `1.250` |
| Ngày | `formatDate` | `25/11/2026` |
| Tương đối | `formatRelativeTime` | `2 giờ trước` |
| Ngày chart | `formatChartDay` | `25/11` |

Nếu API trả tiền dạng string (`payments.amount`), luôn `Number()` trước khi format.
