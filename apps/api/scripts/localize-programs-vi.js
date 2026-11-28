/**
 * Việt hoá tên, mô tả và mục tiêu của 5 chương trình mẫu trong DB.
 *
 * Chạy: npm run localize:programs
 * Idempotent: tìm chương trình theo tên gốc tiếng Anh hoặc tên tiếng Việt,
 * chỉ cập nhật khi tìm thấy. Không đụng tới lịch tập hay bài tập.
 *
 * Lưu ý: đây là dữ liệu mẫu. Chương trình do admin tạo sau này sẽ dùng
 * nội dung admin nhập, không bị script này ghi đè.
 */
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const PROGRAMS = [
  {
    sourceName: 'Bodyweight Foundations (28 Days)',
    name: 'Nền tảng Bodyweight (28 ngày)',
    description:
      'Lộ trình 4 tuần không dụng cụ với 4 buổi mỗi tuần: đẩy, chân, lõi + cardio và circuit toàn thân. Mọi bài đều dùng trọng lượng cơ thể và được AI Coach đếm số lần theo thời gian thực.',
    goals: ['Giảm mỡ', 'Sức mạnh toàn thân', 'Sức bền'],
  },
  {
    sourceName: 'Cardio Endurance Blast',
    name: 'Đốt cháy Cardio & Sức bền',
    description:
      'Lộ trình cardio cường độ cao 4 tuần giúp tăng sức bền, đốt calo và cải thiện sức khoẻ tim mạch.',
    goals: ['Sức bền', 'Giảm cân', 'Sức khoẻ tim mạch'],
  },
  {
    sourceName: 'Core Stability Challenge',
    name: 'Thử thách ổn định lõi',
    description:
      'Chương trình 4 tuần tập trung vào cơ lõi, cải thiện thăng bằng, tư thế và độ ổn định toàn thân.',
    goals: ['Sức mạnh lõi', 'Cải thiện tư thế'],
  },
  {
    sourceName: 'Flexibility & Mobility Flow',
    name: 'Dẻo dai & Linh hoạt',
    description:
      'Chương trình 4 tuần kết hợp động tác giãn cơ và linh hoạt khớp, giảm căng cứng và cải thiện tư thế.',
    goals: ['Dẻo dai', 'Linh hoạt', 'Giảm căng thẳng'],
  },
  {
    sourceName: 'Full Body Strength Plan',
    name: 'Sức mạnh toàn thân',
    description:
      'Lộ trình 4 tuần tập toàn thân giúp tăng sức mạnh và sức bền.',
    goals: ['Tăng cơ', 'Nâng cao sức khoẻ'],
  },
];

async function main() {
  const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl:
      process.env.DB_SSL === 'true'
        ? { rejectUnauthorized: false }
        : undefined,
  });

  await client.connect();
  try {
    for (const program of PROGRAMS) {
      const found = await client.query(
        'SELECT id, name FROM workout_plans WHERE name = $1 OR name = $2 LIMIT 1',
        [program.sourceName, program.name],
      );
      if (!found.rows.length) {
        console.log(`skip   ${program.sourceName} (không có trong DB)`);
        continue;
      }
      await client.query(
        'UPDATE workout_plans SET name = $2, description = $3, goals = $4, updated_at = now() WHERE id = $1',
        [
          found.rows[0].id,
          program.name,
          program.description,
          program.goals,
        ],
      );
      console.log(`update ${found.rows[0].name} -> ${program.name}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
