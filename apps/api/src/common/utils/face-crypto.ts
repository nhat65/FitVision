import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'crypto';

const FORMAT_PREFIX = 'v1';
const IV_BYTES = 12;
const KEY_BYTES = 32;

/**
 * Lấy khoá mã hoá descriptor khuôn mặt.
 * Ưu tiên FACE_TEMPLATE_KEY (hex 64 ký tự hoặc base64 32 byte). Nếu chưa cấu
 * hình, dẫn xuất khoá ổn định từ JWT_ACCESS_SECRET để môi trường dev/deploy
 * hiện có vẫn chạy được mà không cần thêm biến môi trường bắt buộc.
 */
function getTemplateKey(): Buffer {
  const raw = process.env.FACE_TEMPLATE_KEY?.trim();
  if (raw) {
    const candidate = /^[0-9a-f]{64}$/i.test(raw)
      ? Buffer.from(raw, 'hex')
      : Buffer.from(raw, 'base64');
    if (candidate.length !== KEY_BYTES) {
      throw new Error(
        'FACE_TEMPLATE_KEY must be 32 bytes (64 hex chars or base64)',
      );
    }
    return candidate;
  }

  const secret = process.env.JWT_ACCESS_SECRET || 'fitvision-local-face-key';
  return createHash('sha256')
    .update(`fitvision-face-template:${secret}`)
    .digest();
}

/** Mã hoá descriptor thành chuỗi `v1.<iv>.<tag>.<ciphertext>` (base64). */
export function encryptDescriptor(descriptor: number[]): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', getTemplateKey(), iv);
  const plaintext = Buffer.from(JSON.stringify(descriptor), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    FORMAT_PREFIX,
    iv.toString('base64'),
    tag.toString('base64'),
    encrypted.toString('base64'),
  ].join('.');
}

/** Giải mã descriptor đã lưu; ném lỗi nếu dữ liệu bị hỏng/sai khoá. */
export function decryptDescriptor(payload: string): number[] {
  const [prefix, ivB64, tagB64, dataB64] = payload.split('.');
  if (prefix !== FORMAT_PREFIX || !ivB64 || !tagB64 || !dataB64) {
    throw new Error('Invalid encrypted descriptor format');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    getTemplateKey(),
    Buffer.from(ivB64, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);

  const parsed: unknown = JSON.parse(decrypted.toString('utf8'));
  if (!Array.isArray(parsed) || !parsed.every((n) => typeof n === 'number')) {
    throw new Error('Invalid descriptor payload');
  }
  return parsed as number[];
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString('hex');
}

export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Descriptor length mismatch');
  }
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}
