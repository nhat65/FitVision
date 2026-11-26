# Page recipes

Cấu trúc chuẩn cho admin FitVision. Copy pattern, không tự phát minh lại.

## 1. Khung trang

```tsx
<AdminPageHeader
  title={t("admin.users.title")}
  description={t("admin.users.description")}
  actions={<Button><Plus className="mr-2 h-4 w-4" />{t("...")}</Button>}
/>
```

- `h1` dùng `text-2xl sm:text-3xl`, mô tả `text-sm sm:text-base text-muted-foreground`.
- Action chính nằm bên phải, wrap trên mobile.
- Không thêm breadcrumb nếu sidebar đã chỉ vị trí.

## 2. Summary bar (1 dòng, không phải 4 card)

```tsx
<div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
  <span className="flex items-center gap-2 text-sm font-semibold">
    <ClipboardList className="h-4 w-4 text-primary-strong" />
    {t("admin.enrollments.summary.title")}
  </span>
  <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
  <span className="text-sm text-muted-foreground">
    {t("admin.enrollments.summary.total")} <strong className="text-foreground">{total}</strong>
  </span>
  <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
    {t("admin.enrollments.summary.pending")} {pending}
  </span>
</div>
```

Quy tắc:
- Chỉ **một** summary bar mỗi trang. Không dùng 4 `AdminStatCard` ở trang danh sách (stat card dành cho dashboard).
- Số liệu phải có nhãn; không hiện số trần.
- `ml-auto` cho chỉ báo cần chú ý.

## 3. Toolbar trong Card

```tsx
<Card className="overflow-hidden">
  <div className="flex flex-col gap-3 border-b border-border/60 p-4">
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder={t("...")} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select>...</Select>
        <Button variant="outline" size="icon"><RefreshCw className="h-4 w-4" /></Button>
      </div>
    </div>
    <p className="text-xs text-muted-foreground">{t("...")} {total}</p>
  </div>
  ...
</Card>
```

- Search debounce 350–400ms.
- Select lọc có `w-full sm:w-[170px]`, không để full width trên desktop.
- Dòng đếm kết quả là `text-xs`, đặt dưới toolbar, không đặt trong tiêu đề.

## 4. Bảng

```tsx
<div className="overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>{t("...")}</TableHead>
        <TableHead className="hidden md:table-cell">{t("...")}</TableHead>
        <TableHead className="text-right">{t("...")}</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>...</TableBody>
  </Table>
</div>
```

- Luôn bọc `overflow-x-auto`.
- Cột phụ ẩn dần: `hidden md:table-cell` → `lg` → `xl`. Không bao giờ ẩn cột định danh (tên/email).
- Hàng click mở dialog: `className="cursor-pointer"`, có `hover:bg-muted/40`, `focus-visible` giữ nguyên.
- Icon action cuối hàng: `h-8 w-8 p-0`, `variant="ghost"`, có `aria-label`.
- Số liệu căn phải, chữ căn trái, trạng thái căn giữa hoặc trái — nhất quán toàn bộ 7 trang.
- Progress: `h-2 rounded-full bg-muted` + `bg-primary`, kèm % bằng chữ.

## 5. Pagination

```tsx
<div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
  <p className="text-xs text-muted-foreground">{from}–{to} / {total}</p>
  <div className="flex items-center gap-2">
    <Button variant="outline" size="sm" disabled={page === 1}>...</Button>
    <span className="text-sm">{page} / {totalPages}</span>
    <Button variant="outline" size="sm" disabled={page === totalPages}>...</Button>
  </div>
</div>
```

## 6. Dialog chi tiết

```tsx
<DialogContent className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg">
  <DialogHeader className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
      <ClipboardList className="h-5 w-5" />
    </span>
    <div className="min-w-0">
      <DialogTitle className="text-lg font-bold">...</DialogTitle>
      <DialogDescription className="mt-1 truncate text-sm">...</DialogDescription>
    </div>
  </DialogHeader>
  <div className="space-y-4 overflow-y-auto px-6 py-5">...</div>
  <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-4">...</DialogFooter>
</DialogContent>
```

- `grid-rows-[auto_minmax(0,1fr)_auto]` để footer luôn hiện, body scroll.
- `sm:max-w-lg` cho chi tiết, `sm:max-w-2xl` cho form nhiều field.
- Header có icon tile vàng nhạt, không dùng ảnh.
- Hành động nguy hiểm dùng `AlertDialog`, không dùng `Dialog` thường.
- Không nhồi quá 8 field; nhóm bằng `FormSection` + `FieldLabel` trong `components/admin/admin-form.tsx`.

## 7. Bốn trạng thái bắt buộc

| Trạng thái | Component | Ghi chú |
|---|---|---|
| Loading | `AdminPageSkeleton` hoặc `AdminTableSkeleton` | không spinner toàn trang nếu đã có layout |
| Empty | `AdminEmptyState` | có icon, tiêu đề, mô tả, CTA nếu tạo được |
| Error | `AdminErrorState` | có nút thử lại, không chỉ text đỏ |
| Có dữ liệu | bảng/card | — |

Không hiển thị `0` khi đang loading; không hiển thị bảng rỗng không giải thích.

## 8. Dashboard

- 4 `AdminStatCard` tối đa ở hàng đầu (`sm:grid-cols-2 xl:grid-cols-4`).
- Chart doanh thu đặt trong `Card` có tiêu đề + range picker.
- Hoạt động gần đây: danh sách có icon theo loại, timestamp tương đối.
- Không dùng chart khi chỉ có 1–2 điểm dữ liệu; thay bằng empty state có hướng dẫn.

## 9. i18n

- Mọi chuỗi hiển thị: `t("admin.<page>.<key>")`.
- Thêm key phải thêm **cả** `vi` và `en`; `TranslationKey = keyof typeof vi`.
- Không nối chuỗi để tạo câu; dùng placeholder nếu cần (`{count}`).
- Tên trạng thái map qua key, không `status.toUpperCase()`.

## 10. Mobile 390px

- Toolbar xếp dọc, search full width.
- Summary bar wrap, không cắt số.
- Bảng chỉ giữ 3 cột quan trọng nhất; còn lại trong dialog.
- Dialog full width, `max-h-[92vh]`, footer luôn thấy.
- Không có cuộn ngang ở cấp trang; chỉ trong `overflow-x-auto` của bảng/chart.
