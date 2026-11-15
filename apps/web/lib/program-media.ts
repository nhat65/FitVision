/**
 * Ảnh bìa cho thẻ chương trình tập.
 *
 * Chương trình do admin tạo chưa có ảnh riêng, nên suy ra ảnh theo tên/mục tiêu.
 * Khi nào BE trả `imageUrl` thì ưu tiên dùng ảnh đó.
 */

export interface ProgramCoverInput {
  name?: string | null;
  description?: string | null;
  goals?: string[] | null;
  imageUrl?: string | null;
}

interface CoverRule {
  src: string;
  keywords: string[];
}

const COVER_RULES: CoverRule[] = [
  {
    src: "/images/programs/cardio-endurance.jpg",
    keywords: [
      "cardio",
      "endurance",
      "hiit",
      "run",
      "running",
      "jump",
      "tim mạch",
      "sức bền",
      "đốt mỡ",
    ],
  },
  {
    src: "/images/programs/full-body-strength.jpg",
    keywords: [
      "strength",
      "muscle",
      "full body",
      "full-body",
      "power",
      "sức mạnh",
      "cơ bắp",
      "tăng cơ",
    ],
  },
  {
    src: "/images/programs/core-stability.jpg",
    keywords: [
      "core",
      "stability",
      "abs",
      "posture",
      "balance",
      "core strength",
      "thăng bằng",
      "tư thế",
    ],
  },
  {
    src: "/images/programs/flexibility-mobility.jpg",
    keywords: [
      "flexib",
      "mobility",
      "yoga",
      "stretch",
      "pilates",
      "dẻo",
      "giãn cơ",
      "linh hoạt",
    ],
  },
];

/**
 * Trả về ảnh bìa phù hợp, hoặc `null` để thẻ tự vẽ nền gradient.
 *
 * Chấm điểm thay vì khớp từ khóa đầu tiên: tên chương trình có trọng số cao hơn
 * mô tả/mục tiêu, để "Core Stability" không bị nhận nhầm thành "Strength"
 * chỉ vì mục tiêu có chữ "Core Strength".
 */
export function getProgramCover(program: ProgramCoverInput): string | null {
  if (program.imageUrl) return program.imageUrl;

  const name = (program.name ?? "").toLowerCase();
  const body = [program.description ?? "", ...(program.goals ?? [])]
    .join(" ")
    .toLowerCase();

  let best: { src: string; score: number } | null = null;

  for (const rule of COVER_RULES) {
    const score = rule.keywords.reduce(
      (total, keyword) =>
        total +
        (name.includes(keyword) ? 3 : 0) +
        (body.includes(keyword) ? 1 : 0),
      0,
    );

    if (score > 0 && (!best || score > best.score)) {
      best = { src: rule.src, score };
    }
  }

  return best?.src ?? null;
}
