# FitVision

Nền tảng tập luyện cá nhân hoá — **monorepo** quản lý bằng npm workspaces.

## Cấu trúc

```
FitVision/
├─ apps/
│  ├─ api/          # NestJS + TypeORM + PostgreSQL (cổng 8000)
│  └─ web/          # Next.js 16 + React 19 + Tailwind (cổng 3000)
├─ package.json     # script & dependency dùng chung
├─ package-lock.json
└─ .gitignore
```

Mỗi app có `package.json`, `tsconfig.json`, `.env` và `.gitignore` riêng; dependency được hoist về `node_modules` ở root.

## Yêu cầu

- Node.js >= 20.9 (khuyến nghị 20 LTS)
- npm 10+
- PostgreSQL (mặc định `localhost:5432`)

## Cài đặt

```bash
npm install
```

Chỉ có **một** lockfile ở root. Không chạy `npm install` riêng trong `apps/*` và không commit lockfile con.

## Biến môi trường

Repo có sẵn file mẫu (được commit): `apps/api/.env.example`, `apps/web/.env.example`.
Sao chép thành `.env` khi chạy local (file `.env` thật đã được gitignore):

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

- `apps/api/.env`: `PORT`, `NODE_ENV`, `BASE_URL`, `FRONTEND_URL`, `DB_*`, `JWT_*`, `PAYPAL_*`, `SMTP_*`/`EMAIL_*`, `CLOUDINARY_*`
- `apps/web/.env`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CHATBOT_WEBHOOK_URL`

`NEXT_PUBLIC_API_URL` là URL gốc của API, **không** kèm `/api` (code tự ghép tiền tố).
`NEXT_PUBLIC_SITE_URL` là domain công khai của web, dùng cho canonical, `sitemap.xml`, `robots.txt` và ảnh OG. Bỏ trống khi dev sẽ fallback `http://localhost:3000`; khi deploy phải đặt đúng domain thật.

## Deploy

Hướng dẫn đầy đủ cho **Render (API) + Vercel (web)** nằm trong [`DEPLOY.md`](./DEPLOY.md).
Cấu hình API đã có sẵn trong [`render.yaml`](./render.yaml); migration production chạy trong bước build.

## Chạy development

```bash
npm run dev        # chạy song song API (8000) + web (3000)
npm run dev:api    # chỉ API
npm run dev:web    # chỉ web
```

## Build & kiểm tra

```bash
npm run build        # build lần lượt API rồi web
npm run build:api
npm run build:web
npm run typecheck    # tsc --noEmit cho cả hai app
npm run test         # unit test API (Jest)
```

## QA giao diện & camera

Bộ test chạy bằng Chrome thật qua `puppeteer-core` (không tải Chromium). Cần **API (8000) và web (3000) đang chạy** trước khi test:

```bash
npm run qa          # smoke + camera
npm run qa:smoke    # chỉ smoke: route, menu, chat, lọc, footer ở 390/768
npm run qa:camera   # chỉ camera/MediaPipe: fake device, đổi camera, từ chối quyền, http LAN, CDN lỗi
```

Biến môi trường tuỳ chọn:

- `CHROME_PATH`: đường dẫn `chrome.exe` nếu Chrome không nằm ở vị trí mặc định.
- `QA_WEB_URL` (mặc định `http://localhost:3000`), `QA_API_URL` (mặc định `http://localhost:8000`).
- `QA_JWT_SECRET`: secret JWT của API local để ký token QA; mặc định `abcdefgh`.
- `QA_USER_ID`, `QA_USER_EMAIL`, `QA_USER_NAME`: tài khoản dùng cho các trang cần đăng nhập.
- `QA_OUT_DIR`: thư mục xuất file (mặc định `.qa-out/`, đã gitignore).

Nhánh "http LAN" cần web truy cập được qua IP LAN; nếu firewall chặn, test tự chuyển sang giả lập `isSecureContext = false` và ghi rõ trong kết quả.

### Checklist trên điện thoại thật

Bộ test tự động chỉ mô phỏng camera, nên vẫn cần một lượt kiểm tra tay trên máy thật:

- Mở site qua **HTTPS** (hoặc `http://localhost` khi test trên chính máy chạy web).
- Đăng nhập tài khoản có gói AI, mở một buổi tập.
- Lần đầu vào: trình duyệt hỏi quyền camera → chọn **Cho phép**; khung hình hiện và không bị ngược.
- Bấm bắt đầu: khung xương bám theo người, số rep tăng khi tập đúng, đổi động tác không bị treo.
- Bấm **Đổi camera** (góc dưới phải khung hình) để chuyển trước/sau; camera trước lật gương, camera sau thì không, số rep không bị reset.
- Thử từ chối quyền camera → thấy thông báo "Bạn chưa cấp quyền camera" và nút **Thử lại**; cấp lại quyền trong cài đặt trình duyệt rồi thử lại.
- Mở thử qua `http://<IP-LAN>:3000` → thấy thông báo cần HTTPS (đúng như thiết kế).
- Tắt/mở lại màn hình hoặc chuyển app rồi quay lại → camera tự phục hồi hoặc bấm **Thử lại** thành công.

## Migration (TypeORM)

```bash
npm run migration:run
npm run migration:revert
npm run migration:generate -- --name=TenMigration
```

## Thêm dependency

```bash
npm install <package> -w @fitvision/api
npm install <package> -w @fitvision/web
npm install -D <package>            # dependency dùng chung ở root
```

## Ghi chú

- Chạy lệnh trong workspace bằng `npm run <script> -w @fitvision/api` (hoặc `-w @fitvision/web`).
- Script npm của workspace chạy với `cwd` là thư mục app, nên `.env`, `dist`, `.next` vẫn hoạt động như cũ.
- Khi thêm package dùng chung cho cả hai app, có thể tạo `packages/*` và khai báo thêm vào `workspaces`.
