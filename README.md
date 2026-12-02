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

Tạo file local (đã được gitignore):

- `apps/api/.env`: `PORT`, `BASE_URL`, `FRONTEND_URL`, `DB_*`, `JWT_*`, `PAYPAL_*`, `SMTP_*`/`EMAIL_*`, `CLOUDINARY_*`
- `apps/web/.env`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CHATBOT_WEBHOOK_URL`, `NEXT_PUBLIC_SITE_URL`

`NEXT_PUBLIC_SITE_URL` là domain công khai của web, dùng cho canonical, `sitemap.xml`, `robots.txt` và ảnh OG. Bỏ trống khi dev sẽ fallback `http://localhost:3000`; khi deploy phải đặt đúng domain thật.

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
