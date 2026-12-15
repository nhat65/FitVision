import { Logger } from '@nestjs/common';

const logger = new Logger('KnowledgeSync');

export type KnowledgeAction = 'upsert' | 'delete';
export type KnowledgeType = 'exercise' | 'program';

/**
 * Báo cho n8n đồng bộ kho tri thức RAG (workflow "FitVision Knowledge Sync")
 * mỗi khi admin thêm/sửa/xoá bài tập hoặc chương trình.
 *
 * - Chạy nền, không chặn response của API: lỗi mạng/timeout chỉ ghi log.
 * - Bỏ qua hoàn toàn khi `N8N_KNOWLEDGE_WEBHOOK_URL` chưa được cấu hình, nhờ
 *   vậy môi trường không có n8n (ví dụ Render chưa mở tunnel) vẫn chạy bình
 *   thường.
 */
export function syncKnowledge(
  action: KnowledgeAction,
  type: KnowledgeType,
  id: string,
): void {
  const url = process.env.N8N_KNOWLEDGE_WEBHOOK_URL?.trim();
  if (!url || !id) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = process.env.N8N_KNOWLEDGE_TOKEN?.trim();
  if (token) {
    headers['X-FitVision-Token'] = token;
  }

  void fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ action, type, id }),
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) {
        logger.warn(
          `Đồng bộ ${type} ${id} sang n8n thất bại: HTTP ${response.status}`,
        );
      }
    })
    .catch((error) => {
      logger.warn(`Không gọi được n8n knowledge webhook: ${error.message}`);
    })
    .finally(() => clearTimeout(timeout));
}
