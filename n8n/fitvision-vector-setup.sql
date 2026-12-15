-- ============================================================================
-- FitVision · Knowledge base cho RAG (Neon Postgres + pgvector)
-- Chạy 1 lần trên database FitVision (Neon) trước khi bật workflow n8n
-- "FitVision Knowledge Sync".
--
-- Bảng `fitvision_documents` là nơi n8n (node Postgres PGVector Store) lưu
-- vector của bài tập / chương trình. Mỗi dòng = 1 đoạn văn bản đã embed.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS fitvision_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Nội dung tiếng Việt được embed (bài tập hoặc chương trình)
  text text NOT NULL,
  -- { id, type: "exercise" | "program", name, muscle_group, difficulty, source }
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- gemini-embedding-001 trả 3072 chiều
  embedding vector(3072)
);

-- Lọc theo metadata khi truy vấn / xoá (workflow xoá theo metadata->>'id')
CREATE INDEX IF NOT EXISTS fitvision_documents_metadata_idx
  ON fitvision_documents USING gin (metadata);

-- Lưu ý: pgvector chỉ đánh chỉ mục HNSW/IVFFlat cho vector <= 2000 chiều.
-- 3072 chiều nên chưa tạo index vector; với ~25 tài liệu, quét tuần tự vẫn
-- nhanh. Nếu sau này cần scale, đổi cột sang halfvec(3072) hoặc giảm chiều
-- embedding xuống 1536/768.

-- Hàm truy vấn ngữ nghĩa (dùng cho chatbot RAG hoặc kiểm thử bằng SQL):
--   SELECT text, metadata, similarity
--   FROM match_fitvision_documents('<vector>', 5, '{"type":"exercise"}');
CREATE OR REPLACE FUNCTION match_fitvision_documents(
  query_embedding vector(3072),
  match_count int DEFAULT 5,
  filter jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (id uuid, text text, metadata jsonb, similarity float)
LANGUAGE sql
STABLE
AS $$
  SELECT
    d.id,
    d.text,
    d.metadata,
    1 - (d.embedding <=> query_embedding) AS similarity
  FROM fitvision_documents d
  WHERE d.metadata @> filter
  ORDER BY d.embedding <=> query_embedding
  LIMIT match_count;
$$;
