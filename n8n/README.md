# FitVision · Đồng bộ kho tri thức RAG sang n8n

Workflow `FitVision Knowledge Sync` thay cho workflow `VectorDB` cũ (vốn là
pipeline sản phẩm laptop của dự án khác). Nó biến **bài tập** và **chương
trình tập** trong database FitVision thành tài liệu tiếng Việt, embed bằng
Google Gemini rồi lưu vào **Neon Postgres + pgvector** để sau này dùng cho
chatbot/RAG.

```
Admin thêm/sửa/xoá bài tập, chương trình (NestJS)
        │  POST webhook { action, type, id }
        ▼
n8n "FitVision Knowledge Sync"
  1. Chuẩn hoá yêu cầu        (validate action/type/id)
  2. Phân nhánh               (upsert | delete)
  3. Đọc dữ liệu FitVision    (SQL trên Neon, trả JSON)
  4. Xây tài liệu             (nội dung tiếng Việt + metadata)
  5. Xoá vector cũ            (theo metadata->>'id')
  6. Khôi phục tài liệu       (lấy lại tài liệu sau bước xoá)
  7. Lưu vector (PGVector)    (Gemini embedding → fitvision_documents)
```

## 1. Cấu trúc dữ liệu

Bảng `fitvision_documents` được tạo bởi `n8n/fitvision-vector-setup.sql`:

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| `id` | uuid | khoá chính |
| `text` | text | nội dung tiếng Việt đã embed |
| `metadata` | jsonb | `{ id, type, name, muscle_group, difficulty, source }` |
| `embedding` | vector(3072) | `gemini-embedding-001` |

- `metadata.id` = id bài tập/chương trình trong DB FitVision (khoá để xoá &
  lọc).
- `metadata.type` = `exercise` hoặc `program`.
- Một bài tập có thể bị tách thành nhiều dòng nếu nội dung dài hơn 4000 ký tự
  (Text Splitter), nhưng luôn cùng `metadata.id` nên xoá/refresh vẫn đúng.

> pgvector chỉ đánh index HNSW/IVFFlat cho vector ≤ 2000 chiều; 3072 chiều nên
> hiện chưa có index vector. Với ~25 tài liệu, quét tuần tự vẫn tức thời. Khi
> cần scale, đổi cột sang `halfvec(3072)` hoặc giảm chiều embedding.

Hàm `match_fitvision_documents(query_embedding, match_count, filter)` có sẵn để
truy vấn ngữ nghĩa bằng SQL.

## 2. Hợp đồng webhook

`POST {N8N_KNOWLEDGE_WEBHOOK_URL}` · header `X-FitVision-Token: {N8N_KNOWLEDGE_TOKEN}`

```json
{ "action": "upsert", "type": "exercise", "id": "e17fa52b-ebda-45e0-8e12-98c0421d6c04" }
```

| Trường | Giá trị | Ghi chú |
|---|---|---|
| `action` | `upsert` \| `delete` | mặc định `upsert` |
| `type` | `exercise` \| `program` \| `all` | `all` = đồng bộ toàn bộ, chỉ dùng khi chạy tay |
| `id` | UUID | bắt buộc khi `action=delete` hoặc `type` cụ thể |

- Webhook trả `200` ngay (`responseMode: onReceived`), việc embed chạy nền.
- Không có header đúng → `403`.
- Chạy tay: nút **Execute workflow** trong n8n (Manual Trigger) = đồng bộ toàn
  bộ bài tập + chương trình.

NestJS gọi webhook trong `apps/api/src/common/knowledge-sync.ts`, được gắn vào
`ExercisesService` (create/update/remove) và `ProgramsService`
(create/update/pricing/remove). Nếu `N8N_KNOWLEDGE_WEBHOOK_URL` trống thì bỏ
qua, API vẫn chạy bình thường.

## 3. Cài đặt

### 3.1. Tạo bảng trong Neon

Chạy một lần (Neon SQL Editor hoặc `psql`):

```bash
psql "$DATABASE_URL" -f n8n/fitvision-vector-setup.sql
```

### 3.2. Credentials trong n8n

| Credential | Loại | Dùng cho |
|---|---|---|
| `FitVision Neon` | Postgres | đọc dữ liệu + PGVector Store |
| `FitVision Webhook Token` | Header Auth (`X-FitVision-Token`) | xác thực webhook |
| `Google Gemini(PaLM) Api account` | Google Gemini | embedding |

Postgres: host/port/user/password/database lấy từ `apps/api/.env`, SSL =
`require` (Neon).

### 3.3. Import workflow

Cách 1 — n8n UI: **Workflows → Import from File** → `n8n/fitvision-knowledge-sync.json`,
gán lại 2 credential ở trên, **Active**.

Cách 2 — API (cần API key n8n):

```bash
curl -X POST "$N8N_URL/api/v1/workflows" \
  -H "X-N8N-API-KEY: $N8N_API_KEY" -H "Content-Type: application/json" \
  -d @n8n/fitvision-knowledge-sync.json
```

ID node/credential trong file JSON là của instance đang dùng; khi import sang
instance khác, mở từng node chọn lại credential.

### 3.4. Biến môi trường API

```env
# Local: n8n chạy cùng máy
N8N_KNOWLEDGE_WEBHOOK_URL=http://localhost:5678/webhook/fitvision-knowledge
N8N_KNOWLEDGE_TOKEN=<token trong credential Header Auth>
```

- URL webhook **production** (workflow đã Active) là `/webhook/…`;
  `/webhook-test/…` chỉ sống khi bấm "Listen for test event" trong editor.
- Render không gọi được `localhost` của máy bạn. Muốn production cũng đồng bộ,
  mở tunnel công khai cho n8n bằng **ngrok static domain** (free) để URL cố định:

  ```bash
  ngrok config add-authtoken <authtoken>   # một lần
  ngrok http 5678 --url https://<your-static-domain>.ngrok-free.dev
  ```

  rồi đặt `N8N_KNOWLEDGE_WEBHOOK_URL=https://<your-static-domain>.ngrok-free.dev/webhook/fitvision-knowledge`
  trên Render. Không có tunnel thì để trống — chỉ mất tính năng đồng bộ tự động.
  Thay đổi tạo trong lúc tunnel tắt không tự retry: bật lại ngrok rồi chạy
  **Execute workflow** để full sync.

### 3.5. Workflow Chatbot v2 (chatbot trên web)

Workflow `Chatbot v2` phục vụ bong bóng chat ở góc phải website.

```
Web (apps/web/components/chatbot.tsx)
    │  POST { message, sessionId, locale, timestamp, user }
    ▼
n8n "Chatbot v2" — /webhook/chatbot2
  1. Chuẩn hoá yêu cầu     (Code: đọc payload, chọn ngôn ngữ, ghép hồ sơ user
                            và system prompt tiếng Việt/Anh)
  2. RAG AI Agent          (OpenAI-compatible Chat Model + Postgres Chat Memory
                            + tool fitvision_knowledge)
  3. FitVision Knowledge   (PGVector retrieve-as-tool trên Neon,
                            `fitvision_documents`, embedding gemini-embedding-001)
  4. Respond to Webhook    (JSON `{ "response": "..." }`)
```

- Memory lưu ở bảng `fitvision_chat_memory` (tự tạo). `sessionKey` =
  `sessionId`: user id khi đã đăng nhập, mã ngẫu nhiên lưu `localStorage` khi
  là khách → không lẫn lịch sử chat giữa các trình duyệt.
- Chat model dùng node **OpenAI Chat Model** trỏ tới gateway tương thích
  OpenAI `https://llm.mrdnd.dev/v1` với model `gemini-3.8-flash-high`
  (credential **FitVision LLM (mrdnd.dev)**). Embedding của kho tri thức vẫn
  dùng Google Gemini `gemini-embedding-001`.
- Node **Google Gemini Chat Model** (model `models/gemini-3.5-flash-lite`) được
  giữ sẵn trên canvas nhưng **không nối** vào `RAG AI Agent` — khi cần dùng bản
  miễn phí lúc phát triển, chỉ cần nối node này và ngắt node OpenAI (chỉ nối
  một chat model tại một thời điểm).
- Webhook bật CORS (`allowedOrigins: *`) để trình duyệt gọi trực tiếp được.
- Import: `n8n/fitvision-chatbot.json` → gán credential **FitVision Neon**
  (Postgres), **FitVision LLM (mrdnd.dev)** (OpenAI) và **Google Gemini**
  (embedding) → **Active**.
- Web production cần `NEXT_PUBLIC_CHATBOT_WEBHOOK_URL` trỏ tới
  `https://<ngrok-static-domain>/webhook/chatbot2` (xem `DEPLOY.md` 1.2.3).
- Workflow `VectorDB` cũ (dữ liệu sản phẩm laptop của dự án khác) được giữ
  inactive làm backup, không dùng cho FitVision.

## 4. Kiểm chứng

1. Đăng nhập admin → sửa một bài tập → lưu.
2. n8n **Executions** có bản ghi `success` (workflow `FitVision Knowledge Sync`).
3. Kiểm tra DB:

```sql
SELECT metadata->>'type' AS type,
       metadata->>'name' AS name,
       left(text, 80) AS preview
FROM fitvision_documents
ORDER BY metadata->>'type', metadata->>'name';
```

4. Truy vấn ngữ nghĩa (thay vector bằng embedding thật):

```sql
SELECT metadata->>'name', similarity
FROM match_fitvision_documents('<vector 3072 chiều>'::vector, 5, '{"type":"exercise"}');
```

## 5. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| Webhook `403` | thiếu/sai `X-FitVision-Token` |
| Webhook `404` | workflow chưa Active, hoặc dùng `/webhook-test/` khi không ở chế độ test |
| Node Postgres lỗi `relation "fitvision_documents" does not exist` | chưa chạy `fitvision-vector-setup.sql` |
| Node embeddings lỗi 400/404 | API key Gemini hết hạn hoặc model không khả dụng ở khu vực |
| Vector không đổi sau khi sửa | `N8N_KNOWLEDGE_WEBHOOK_URL` trống, hoặc API Render không với tới n8n local |
| Trùng tài liệu | hiếm; chạy tay toàn bộ để đồng bộ lại (xoá theo `metadata.id` trước khi insert) |
