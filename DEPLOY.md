# Deploy FitVision (Render + Vercel)

Hướng dẫn deploy miễn phí, không cần domain riêng:

- **API** (NestJS + PostgreSQL/Neon) → [Render](https://render.com), domain `https://fitvision-api.onrender.com`
- **Web** (Next.js) → [Vercel](https://vercel.com), domain `https://<project>.vercel.app`
- **Database** → [Neon](https://neon.tech) (đã có sẵn)
- **Thanh toán** → PayPal (sandbox để test, live khi chạy thật)

```
Người dùng ──HTTPS──> Vercel (web, Next.js)
                          │  NEXT_PUBLIC_API_URL
                          ▼
                     Render (API, NestJS) ──SSL──> Neon (PostgreSQL)
                          │
                          ├──> PayPal (order + webhook)
                          ├──> SMTP (mail xác thực / quên mật khẩu)
                          └──> Cloudinary (ảnh/video)
```

> Thứ tự bắt buộc: **Render (API) trước → lấy URL API → Vercel (web) sau**. Sau đó quay lại Render điền
> `FRONTEND_URL` và `BASE_URL` thật, rồi tạo webhook PayPal.

---

## 0. Chuẩn bị

- Repo đã push lên GitHub, nhánh `main`.
- Tài khoản Render, Vercel, Neon, PayPal Developer, Cloudinary, SMTP.
- Node 20 (repo có `.nvmrc` = `20`; Render đọc file này).
- Sinh 2 secret JWT (chạy 2 lần):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

- Lấy chuỗi kết nối Neon tại **Neon Dashboard → Connect**: tách thành các biến
  `DB_HOST`, `DB_PORT` (5432), `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`.
  Neon bắt buộc SSL → `DB_SSL=true`.

---

## 1. Deploy API lên Render

### 1.1. Tạo Blueprint

1. Render Dashboard → **New → Blueprint**.
2. Chọn repo FitVision → branch `main`.
3. Render đọc `render.yaml` ở root và tạo service `fitvision-api` (plan Free, region Singapore).
4. Điền các biến `sync: false` khi được hỏi (danh sách ở mục 1.2), rồi **Apply**.

Build của Render chạy:

```
npm ci --include=dev
npm run build -w @fitvision/api
npm run migration:run:prod -w @fitvision/api   # migration chạy trên dist
```

rồi start bằng `npm run start:prod -w @fitvision/api`.

> `--include=dev` là bắt buộc: `NODE_ENV=production` sẽ bỏ devDependencies (Nest CLI, TypeScript)
> và build sẽ fail nếu thiếu cờ này.

### 1.2. Biến môi trường API

| Biến | Ví dụ / ghi chú |
| --- | --- |
| `NODE_ENV` | `production` (đã đặt trong `render.yaml`) |
| `DB_SSL` | `true` (đã đặt trong `render.yaml`) |
| `BASE_URL` | `https://fitvision-api.onrender.com` — domain thật Render cấp |
| `FRONTEND_URL` | `https://<project>.vercel.app` — domain thật Vercel cấp |
| `DB_HOST` | host Neon, thường `ep-xxx.ap-southeast-1.aws.neon.tech` |
| `DB_PORT` | `5432` |
| `DB_USERNAME` | user Neon |
| `DB_PASSWORD` | password Neon |
| `DB_NAME` | tên database Neon (`neondb` hoặc tên riêng) |
| `JWT_ACCESS_SECRET` | chuỗi random 96 ký tự |
| `JWT_REFRESH_SECRET` | chuỗi random khác |
| `PAYPAL_CLIENT_ID` | PayPal Developer → App → Client ID |
| `PAYPAL_SECRET` | App Secret |
| `PAYPAL_BASE_URL` | sandbox: `https://api-m.sandbox.paypal.com`; live: `https://api-m.paypal.com` |
| `PAYPAL_WEBHOOK_ID` | tạo ở mục 2, điền sau cũng được |
| `MAIL_WEBHOOK_URL` | URL Apps Script `/exec` — **khuyến nghị cho Render free** |
| `MAIL_WEBHOOK_SECRET` | chuỗi random, khớp `SECRET` trong Apps Script |
| `EMAIL_USER` | chỉ dùng khi gửi SMTP; bỏ trống nếu dùng webhook |
| `EMAIL_PASSWORD` | chỉ dùng khi gửi SMTP |
| `SMTP_HOST` | `smtp.gmail.com` (local) hoặc `in-v3.mailjet.com` (SMTP dự phòng) |
| `SMTP_PORT` | `587` (Gmail) hoặc `588` (Mailjet) |
| `MAIL_FROM` | `FitVision <địa chỉ gửi>` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Dashboard |
| `CLOUDINARY_API_KEY` | Cloudinary Dashboard |
| `CLOUDINARY_API_SECRET` | Cloudinary Dashboard |

`PORT` do Render tự cấp, **không** khai báo. Không thêm `/api` vào `BASE_URL`.

> **Quan trọng — Render free chặn SMTP cổng 25/465/587** (từ 26/9/2025), nên Gmail
> SMTP sẽ timeout dù mật khẩu đúng. Cách khuyến nghị: gửi qua **Google Apps Script
> webhook** (HTTPS 443), dùng Gmail có sẵn, không cần domain/số điện thoại.
> Khi có `MAIL_WEBHOOK_URL`, API tự bỏ qua SMTP.

### 1.2.1. Gửi mail trên Render free bằng Google Apps Script

1. Mở [script.google.com](https://script.google.com) → **New project**.
2. Dán code dưới đây, đổi `SECRET` thành một chuỗi random dài (ví dụ output của
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
3. **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
   - Bấm **Deploy**, cấp quyền: **Advanced → Go to … → Allow**.
4. Copy URL kết thúc bằng `/exec`.
5. Trên Render, đặt:
   ```
   MAIL_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
   MAIL_WEBHOOK_SECRET=<đúng SECRET trong script>
   ```
6. Save → Render redeploy → đăng ký lại. Gmail thường cho **100 người nhận/ngày**.

```js
const SECRET = 'doi_thanh_chuoi_random_dai';
const FROM_NAME = 'FitVision';

function doPost(e) {
  try {
    const data = JSON.parse((e.postData || {}).contents || '{}');
    if (!data.secret || data.secret !== SECRET) {
      return json({ ok: false, error: 'unauthorized' });
    }
    const to = String(data.to || '').trim();
    const subject = String(data.subject || '').trim();
    if (!to || !subject) return json({ ok: false, error: 'missing to/subject' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
      return json({ ok: false, error: 'invalid recipient' });
    }
    if (MailApp.getRemainingDailyQuota() < 1) {
      return json({ ok: false, error: 'daily quota exceeded' });
    }
    MailApp.sendEmail({
      to,
      subject,
      body: String(data.text || ' '),
      htmlBody: String(data.html || ''),
      name: FROM_NAME,
    });
    return json({ ok: true, remaining: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return json({ ok: false, error: String((err && err.message) || err) });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
```

Test nhanh (thay URL và secret):

```bash
curl -L -X POST "<URL_APPS_SCRIPT>" \
  -H "Content-Type: application/json" \
  -d '{"secret":"<SECRET>","to":"email-cua-ban@gmail.com","subject":"Test FitVision","text":"Hello"}'
```

Kỳ vọng `{"ok":true,...}`. Nếu sửa code script, vào **Manage deployments → Edit → New version**
để giữ nguyên URL.

> Phương án dự phòng nếu không dùng Apps Script: Mailjet SMTP `in-v3.mailjet.com:588`
> (free 6.000 mail/tháng, không cần số điện thoại), hoặc nâng Render paid rồi giữ Gmail `587`.
> Brevo thường yêu cầu xác thực số điện thoại nên không khuyến nghị.

### 1.2.2. Đồng bộ kho tri thức RAG sang n8n (tuỳ chọn)

Khi admin thêm/sửa/xoá bài tập hoặc chương trình, API gọi webhook n8n để embed
nội dung vào Neon (`fitvision_documents`, pgvector) cho chatbot RAG.

```env
# n8n chạy local cùng máy
N8N_KNOWLEDGE_WEBHOOK_URL=http://localhost:5678/webhook/fitvision-knowledge
N8N_KNOWLEDGE_TOKEN=<token Header Auth của workflow>
```

- Để trống cả hai biến thì API bỏ qua bước đồng bộ, không ảnh hưởng chức năng khác.
- Render **không** gọi được `localhost` của máy bạn: cần mở tunnel cho n8n. Dùng
  **ngrok static domain** (free) để URL không đổi sau mỗi lần bật máy:

  ```bash
  ngrok config add-authtoken <authtoken>       # một lần
  ngrok http 5678 --url https://<your-static-domain>.ngrok-free.dev
  ```

  Rồi đặt trên Render:

  ```env
  N8N_KNOWLEDGE_WEBHOOK_URL=https://<your-static-domain>.ngrok-free.dev/webhook/fitvision-knowledge
  ```

- Tắt máy/ngrok thì tunnel đứt: website vẫn chạy bình thường, chỉ bước đồng bộ
  vector bị bỏ qua (log warning). Thay đổi tạo trong lúc tunnel tắt **không tự
  đồng bộ lại** — sau khi bật lại ngrok, chạy **Execute workflow** trong n8n
  (“FitVision Knowledge Sync”) để full sync.
- Tạo bảng: chạy `n8n/fitvision-vector-setup.sql` trên Neon (một lần).
- Chi tiết workflow, hợp đồng webhook, cách import: `n8n/README.md`.

### 1.2.3. Chatbot web gọi n8n (Chatbot v2)

Chatbot nổi ở góc phải gọi webhook production `/webhook/chatbot2` của workflow
`Chatbot v2`. Trên Vercel, đặt biến (nhúng lúc build → phải **Redeploy**):

```env
NEXT_PUBLIC_CHATBOT_WEBHOOK_URL=https://<your-static-domain>.ngrok-free.dev/webhook/chatbot2
```

Để trống thì web dùng giá trị mặc định trong `apps/web/components/chatbot.tsx`:
`http://localhost:5678/webhook/chatbot2` khi dev và tunnel ngrok static khi
production. Workflow phải **Active**, n8n + ngrok phải chạy thì chatbot mới trả
lời. Dùng `/webhook/chatbot2` (production), **không** dùng `/webhook-test/...`.


### 1.3. Kiểm tra API

```bash
curl -i https://fitvision-api.onrender.com/api/programs
```

Kỳ vọng `200` và JSON danh sách chương trình (route công khai, dùng làm health check).
Nếu `502`/timeout lần đầu: free tier đang cold start, đợi 30–60 giây rồi thử lại.

Xem log tại Render → service → **Logs**. Build fail thường do thiếu biến DB hoặc migration lỗi.

---

## 2. Tạo webhook PayPal

1. [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/) → **Apps & Credentials** → chọn app (Sandbox/Live).
2. Mục **Webhooks** → **Add Webhook**.
3. **Webhook URL**:

```
https://fitvision-api.onrender.com/api/billing/paypal/webhook
```

4. Chọn các event:
   - `PAYMENT.CAPTURE.COMPLETED`
   - `PAYMENT.CAPTURE.DENIED`
   - `PAYMENT.CAPTURE.REFUNDED`
5. Lưu → copy **Webhook ID** → dán vào biến `PAYPAL_WEBHOOK_ID` trên Render → **Save** (Render tự redeploy).

> Chưa điền `PAYPAL_WEBHOOK_ID` thì endpoint webhook trả `400` cho mọi request.
> Đây là chủ ý để tránh nhận dữ liệu giả.

`return_url` của PayPal lấy từ `BASE_URL`, nên `BASE_URL` phải đúng domain API, không phải domain web.

---

## 3. Deploy web lên Vercel

1. Vercel Dashboard → **Add New → Project** → import repo FitVision.
2. Cấu hình:
   - **Framework Preset**: Next.js
   - **Root Directory**: `apps/web`
   - **Build Command**: để mặc định (`next build`)
   - **Install Command**: để mặc định (Vercel tự nhận npm workspace ở root)
   - **Output Directory**: để mặc định
3. Thêm Environment Variables cho **Production** (và Preview nếu cần):

| Biến | Giá trị |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://fitvision-api.onrender.com` (**không** có `/api`) |
| `NEXT_PUBLIC_SITE_URL` | `https://<project>.vercel.app` |
| `NEXT_PUBLIC_CHATBOT_WEBHOOK_URL` | `https://<ngrok-static-domain>/webhook/chatbot2` (xem 1.2.3) |

4. **Deploy**.
5. Copy domain production Vercel → quay lại Render, sửa `FRONTEND_URL` thành domain đó → **Save**.
6. Kiểm tra `BASE_URL` trên Render đúng domain API → nếu vừa sửa thì redeploy API.

> `NEXT_PUBLIC_*` được nhúng vào bundle lúc **build**. Đổi giá trị trên Vercel phải **Redeploy**
> mới có hiệu lực.

### CORS và domain preview

`FRONTEND_URL` so khớp **chính xác** origin và hỗ trợ nhiều origin ngăn cách bằng dấu phẩy:

```
https://fitvision.vercel.app,https://fitvision-git-main-abc.vercel.app
```

Domain preview `*.vercel.app` mới của mỗi lần deploy sẽ bị CORS chặn nếu không khai báo.
Cách gọn nhất: chỉ dùng domain production, hoặc thêm từng preview URL khi cần test.

---

## 4. Checklist kiểm chứng production

- [ ] `GET /api/programs` trả `200`.
- [ ] Mở web Vercel: trang chủ tải, không có lỗi CORS trong Console.
- [ ] Đăng ký tài khoản mới → nhận mail xác thực → bấm link → tài khoản active.
- [ ] Đăng nhập, refresh trang vẫn giữ phiên.
- [ ] Quên mật khẩu → nhận mail → đặt lại → đăng nhập bằng mật khẩu mới.
- [ ] Vào trang thanh toán, tạo order PayPal sandbox → thanh toán bằng tài khoản sandbox → redirect về web.
- [ ] Sau thanh toán: quyền lợi (gói AI / chương trình) được cộng đúng; mua nối tiếp cộng dồn hạn.
- [ ] Render → Logs có dòng webhook `PAYMENT.CAPTURE.COMPLETED` xác thực thành công (không có `Invalid signature`).
- [ ] Upload ảnh đại diện thành công (đi qua Cloudinary).
- [ ] `https://<project>.vercel.app/sitemap.xml` và `/robots.txt` trỏ đúng domain web.
- [ ] Trang admin: tài khoản thường bị chặn, tài khoản admin vào được.

Kiểm tra CORS nhanh:

```bash
curl -i -X OPTIONS https://fitvision-api.onrender.com/api/auth/login \
  -H "Origin: https://<project>.vercel.app" \
  -H "Access-Control-Request-Method: POST"
```

Kỳ vọng có header `access-control-allow-origin: https://<project>.vercel.app`.

---

## 5. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Build Render fail ở `nest build` | Thiếu devDependencies | Giữ `npm ci --include=dev` trong `render.yaml` |
| Build fail ở bước migration | Sai `DB_*`, thiếu `DB_SSL=true`, IP Neon bị chặn | Kiểm tra lại Connect string; Neon cho phép public endpoint |
| API `500` khi query DB | `DB_SSL` sai hoặc DB sleep | Neon free tự bật lại sau vài giây; thử lại |
| Web gọi API bị CORS | `FRONTEND_URL` thiếu/sai domain, có dấu `/` cuối | Sửa đúng origin, không thêm path, lưu rồi redeploy |
| Web gọi nhầm `localhost:8000` | Thiếu `NEXT_PUBLIC_API_URL` hoặc chưa redeploy | Thêm biến rồi Redeploy |
| PayPal redirect về `localhost:3000` | `BASE_URL`/`FRONTEND_URL` còn giá trị local | Cập nhật domain thật trên Render |
| Webhook trả `400` | Chưa có `PAYPAL_WEBHOOK_ID`, hoặc URL/ID không khớp app | Điền đúng Webhook ID của cùng app sandbox/live |
| Đăng ký báo `Could not send verification email` | Render free chặn outbound SMTP `25/465/587` | Dùng Google Apps Script webhook (mục 1.2.1) hoặc nâng Render paid |
| SMTP timeout / `ETIMEDOUT` trong Render Logs | Cổng SMTP bị Render free chặn | Bật `MAIL_WEBHOOK_URL` để gửi qua HTTPS |
| Không nhận mail | Dùng mật khẩu Gmail thường thay vì App Password | Bật 2FA, tạo App Password 16 ký tự |
| Request đầu tiên rất chậm | Render free ngủ sau ~15 phút không dùng | Chờ cold start; có thể dùng cron ping hoặc nâng plan |
| Ảnh upload mất sau redeploy | Ổ đĩa Render là tạm thời | Ảnh/video phải lưu Cloudinary (đã cấu hình) |

---

## 6. Lưu ý free tier

- **Render free**: service ngủ sau ~15 phút không có request; request kế tiếp cold start 30–60 giây.
  Giới hạn instance hours/tháng; đủ cho demo đồ án.
- **Render ổ đĩa tạm**: không lưu file vào `apps/api/public/uploads` cho dữ liệu thật.
- **Vercel Hobby**: giới hạn băng thông/build cho mục đích cá nhân, không thương mại.
- **Neon free**: database có thể sleep; tự wake khi có query.
- **PayPal sandbox**: dùng tài khoản sandbox để test; chỉ đổi `PAYPAL_BASE_URL` + credentials live khi thuyết trình/chạy thật.
- Migration chạy trong build: tránh deploy 2 lần song song để không tranh chấp migration.

---

## 7. Cập nhật về sau

- Đổi code → push `main`: Render và Vercel tự deploy (Blueprint bật `autoDeploy`).
- Thêm migration: tạo file trong `apps/api/src/migrations`, commit; build Render sẽ tự chạy.
- Đổi biến môi trường: sửa trên dashboard → Render tự redeploy; Vercel cần **Redeploy** thủ công.
- Rollback Vercel: chọn deployment cũ → **Promote to Production**.
- Rollback Render: chọn deploy cũ → **Rollback** (không tự revert migration DB).
