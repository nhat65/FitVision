---
name: fitvision-ui
description: "Quy chuẩn UI riêng cho FitVision (kem + vàng gold): token màu/typo/spacing, luật chống cảm giác 'do AI tạo', cấu trúc trang admin chuẩn (summary bar, toolbar, bảng, dialog), checklist trước khi giao và script audit tĩnh + chụp ảnh. Dùng khi tạo, sửa hoặc review bất kỳ trang/component nào trong apps/web, đặc biệt khu vực /admin."
---

# FitVision UI

Skill này **thay thế** phần palette/style suggestion của `ui-ux-pro-max` cho dự án FitVision.
Chỉ lấy từ `ui-ux-pro-max` các rule UX/accessibility; **không** lấy màu, font hay style mới.

## Nguyên tắc gốc

1. **Brand trước, trend sau.** Kem `#f4eee2` + vàng gold `#e5b33a` là bất biến. Không gradient, không glassmorphism, không dark mode cho admin.
2. **Dữ liệu thật tạo cảm giác thật.** Tên Việt, `₫`, `dd/MM/yyyy`, số bản ghi, trạng thái trống, lỗi mạng. Không `John Doe`, `$1,234.00`, `99.9%`.
3. **Phân cấp bằng nhịp, không bằng trang trí.** Spacing scale 4/8/12/16/24/32/48. Chỉ một lớp nổi bật mỗi màn hình.
4. **Nhất quán > sáng tạo.** 7 trang admin phải cùng một ngôn ngữ thị giác. Cái mới chỉ được thêm khi đã có trong `page-recipes.md`.

## Khi nào dùng

- Tạo trang admin mới, thêm tab/dialog/bảng
- Sửa UI bị "trông giống AI", lệch brand, lệch pattern
- Review trước khi commit hoặc trước khi demo
- Refactor component dùng chung trong `components/admin/`

Không dùng cho: logic API, schema DB, hạ tầng, script không đổi giao diện.

## Workflow bắt buộc

1. **Đọc `references/tokens.md`** — chỉ dùng token ở đó, không bịa hex/px mới.
2. **Chọn recipe** trong `references/page-recipes.md`. Trang mới phải tái sử dụng `AdminPageHeader`, `AdminStatCard`, `AdminEmptyState`, `AdminErrorState`, `AdminTableSkeleton`.
3. **Viết code**, tuân `references/anti-slop.md`. Mọi chuỗi UI đi qua `t()` và thêm cả `vi` + `en` trong `lib/i18n.ts`.
4. **Chạy audit**:
   ```bash
   node .opencode/skills/fitvision-ui/scripts/audit.mjs            # admin (mặc định)
   node .opencode/skills/fitvision-ui/scripts/audit.mjs --set app  # trang khách hàng
   ```
   Phải hết `FAIL`. `WARN` phải giải thích được.
5. **Chụp ảnh và tự chấm** theo `references/review-checklist.md`:
   ```bash
   node .opencode/skills/fitvision-ui/scripts/screenshots.mjs            # admin
   node .opencode/skills/fitvision-ui/scripts/screenshots.mjs --set app  # khách hàng
   ```
   Xem ảnh ở 390 / 768 / 1440 trước khi báo xong.

## Luật cứng (vi phạm = fail)

- Không `bg-gradient-*`, không `from-/via-/to-<color>-<shade>`.
- Không `purple|violet|fuchsia|indigo|pink` (mọi shade).
- Không `backdrop-blur` ngoài overlay của dialog.
- Không emoji làm icon. Chỉ `lucide-react`, stroke mặc định, size 4/5/6.
- Không hex trong `.tsx`. Dùng `var(--*)` hoặc class semantic.
- Không `text-primary` cho chữ trên nền sáng — dùng `text-primary-strong`.
- Không `text-gray-400`/`slate-400`. Dùng `text-muted-foreground`.
- Không body text dưới 12px.
- Không hardcode tiếng Anh trong JSX. Không `$`, `MM/DD/YYYY`.
- Không xoá focus ring, không `!important`.
- Mọi trang có đủ 4 trạng thái: loading, empty, error, có dữ liệu.
- Bảng luôn nằm trong `overflow-x-auto`.

## File trong skill

| File | Nội dung |
|---|---|
| `references/tokens.md` | Màu, typography, spacing, radius, shadow, motion, format dữ liệu |
| `references/anti-slop.md` | 12 luật cấm + dấu hiệu "AI smell" + cách thay thế |
| `references/page-recipes.md` | Cấu trúc chuẩn: header, summary bar, toolbar, bảng, dialog, states |
| `references/review-checklist.md` | 18 mục chấm pass/fail trước khi giao |
| `scripts/audit.mjs` | Quét tĩnh, zero-dependency, exit 1 nếu có FAIL; `--set app` cho trang khách hàng |
| `scripts/screenshots.mjs` | Chụp trang admin/khách hàng × 3 breakpoint, phát hiện tràn ngang; `--set app` |

## Ghi chú phối hợp với ui-ux-pro-max

Được phép dùng `ui-ux-pro-max` để tra rule UX, accessibility, chart, form.
**Không** dùng `--design-system` của nó cho FitVision vì output sẽ đề xuất palette/style khác brand
(ví dụ glassmorphism + dark + accent xanh lá). Nếu đã lỡ chạy, bỏ toàn bộ phần COLORS/STYLE/TYPOGRAPHY.
