/**
 * Seed 5 chương trình tập bodyweight theo các lộ trình tham khảo:
 * - r/bodyweightfitness Primer / Minimalist / Recommended Routine
 * - Các bài HIIT & core stability phổ biến (Peloton, Verywell Fit, Healthline)
 *
 * Chạy: npm run seed:five-programs
 * Idempotent: tìm chương trình theo tên; nếu đã có thì cập nhật metadata +
 * thay lịch tập, nếu chưa có thì tạo mới. Sau đó báo n8n đồng bộ RAG.
 */
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const PROGRAMS = [
  {
    name: 'Khởi đầu Bodyweight (2 tuần)',
    imageUrl:
      'https://res.cloudinary.com/da2ahu3jv/image/upload/v1797502162/programs/khoi-dau-bodyweight-2-tuan.jpg',
    imagePublicId: 'programs/khoi-dau-bodyweight-2-tuan',
    description:
      'Làm quen 6 động tác nền tảng trong 2 tuần, 3 buổi/tuần, mỗi buổi khoảng 20 phút. Ưu tiên tư thế chuẩn và thói quen tập đều trước khi tăng cường độ.',
    goals: ['Nâng cao sức khoẻ', 'Sức mạnh toàn thân'],
    totalDays: 14,
    durationWeeks: 2,
    durationPerSession: '20 min',
    caloriesPerSession: 160,
    difficulty: 'beginner',
    sessionsPerWeek: 3,
    schedule: {
      Monday: [
        ['Knee Push-up', 3, '8', 60],
        ['Squat', 3, '10', 60],
        ['Glute Bridge', 3, '12', 45],
        ['Jumping Jack', 3, '15', 30],
      ],
      Wednesday: [
        ['Knee Push-up', 3, '10', 60],
        ['Reverse Lunge', 3, '8', 60],
        ['Sit-up', 3, '10', 45],
        ['High Knees', 3, '20', 30],
      ],
      Friday: [
        ['Push-up', 3, '5', 75],
        ['Squat', 3, '12', 60],
        ['Glute Bridge', 3, '15', 45],
        ['Jumping Jack', 3, '20', 30],
      ],
    },
  },
  {
    name: 'Toàn thân tối giản (4 tuần)',
    imageUrl:
      'https://res.cloudinary.com/da2ahu3jv/image/upload/v1797502163/programs/toan-than-toi-gian-4-tuan.jpg',
    imagePublicId: 'programs/toan-than-toi-gian-4-tuan',
    description:
      'Lộ trình circuit 4 động tác lấy cảm hứng từ Minimalist Routine của r/bodyweightfitness: mỗi buổi chỉ 4 bài, 3 buổi/tuần, khoảng 25 phút, tập trung vào chùng chân, đẩy, mông và lõi.',
    goals: ['Sức mạnh toàn thân', 'Sức bền'],
    totalDays: 28,
    durationWeeks: 4,
    durationPerSession: '25 min',
    caloriesPerSession: 220,
    difficulty: 'beginner',
    sessionsPerWeek: 3,
    schedule: {
      Monday: [
        ['Reverse Lunge', 3, '10', 45],
        ['Push-up', 3, '8', 60],
        ['Glute Bridge', 3, '15', 45],
        ['Sit-up', 3, '12', 45],
      ],
      Wednesday: [
        ['Squat', 3, '12', 45],
        ['Knee Push-up', 3, '10', 60],
        ['Mountain Climber', 3, '20', 45],
        ['Sit-up', 3, '12', 45],
      ],
      Friday: [
        ['Reverse Lunge', 3, '12', 45],
        ['Push-up', 3, '10', 60],
        ['Glute Bridge', 3, '15', 45],
        ['Jumping Jack', 3, '20', 30],
      ],
    },
  },
  {
    name: 'Sức mạnh nền tảng (4 tuần)',
    imageUrl:
      'https://res.cloudinary.com/da2ahu3jv/image/upload/v1797502164/programs/suc-manh-nen-tang-4-tuan.jpg',
    imagePublicId: 'programs/suc-manh-nen-tang-4-tuan',
    description:
      'Lộ trình toàn thân 3 buổi/tuần theo khung Recommended Routine của r/bodyweightfitness (đẩy – chân – lõi – cardio), khoảng 35 phút mỗi buổi, tăng dần số hiệp và số lần theo tuần.',
    goals: ['Sức mạnh toàn thân', 'Tăng cơ', 'Sức bền'],
    totalDays: 28,
    durationWeeks: 4,
    durationPerSession: '35 min',
    caloriesPerSession: 300,
    difficulty: 'beginner',
    sessionsPerWeek: 3,
    schedule: {
      Monday: [
        ['Push-up', 3, '8', 90],
        ['Squat', 3, '10', 90],
        ['Glute Bridge', 3, '12', 60],
        ['Sit-up', 3, '10', 60],
        ['High Knees', 3, '20', 30],
      ],
      Wednesday: [
        ['Knee Push-up', 3, '10', 60],
        ['Reverse Lunge', 3, '10', 90],
        ['Mountain Climber', 3, '20', 60],
        ['Sit-up', 3, '12', 60],
        ['Jumping Jack', 3, '20', 30],
      ],
      Friday: [
        ['Push-up', 3, '10', 90],
        ['Jump Squat', 3, '8', 90],
        ['Glute Bridge', 3, '15', 60],
        ['High Knees', 3, '25', 30],
        ['Mountain Climber', 3, '20', 30],
      ],
    },
  },
  {
    name: 'Đốt mỡ HIIT Bodyweight (4 tuần)',
    imageUrl:
      'https://res.cloudinary.com/da2ahu3jv/image/upload/v1797502166/programs/dot-mo-hiit-bodyweight-4-tuan.jpg',
    imagePublicId: 'programs/dot-mo-hiit-bodyweight-4-tuan',
    description:
      'Chương trình cardio cường độ cao 4 tuần, 4 buổi/tuần, 30 phút mỗi buổi. Kết hợp nhảy dang tay, nâng gối, leo núi, squat bật và chống đẩy để tăng nhịp tim và đốt calo.',
    goals: ['Giảm mỡ', 'Sức bền', 'Sức khoẻ tim mạch'],
    totalDays: 28,
    durationWeeks: 4,
    durationPerSession: '30 min',
    caloriesPerSession: 380,
    difficulty: 'intermediate',
    sessionsPerWeek: 4,
    schedule: {
      Monday: [
        ['Jumping Jack', 3, '25', 30],
        ['Squat', 3, '15', 45],
        ['Mountain Climber', 3, '24', 45],
        ['Push-up', 3, '10', 60],
      ],
      Tuesday: [
        ['High Knees', 3, '30', 30],
        ['Reverse Lunge', 3, '12', 45],
        ['Jump Squat', 3, '10', 60],
        ['Sit-up', 3, '15', 45],
      ],
      Friday: [
        ['Jumping Jack', 3, '30', 30],
        ['Squat', 3, '15', 45],
        ['Mountain Climber', 3, '30', 45],
        ['Push-up', 3, '12', 60],
      ],
      Saturday: [
        ['High Knees', 3, '30', 30],
        ['Reverse Lunge', 3, '12', 45],
        ['Jump Squat', 3, '8', 60],
        ['Glute Bridge', 3, '15', 45],
        ['Sit-up', 3, '15', 45],
      ],
    },
  },
  {
    name: 'Sức mạnh Calisthenics (4 tuần)',
    imageUrl:
      'https://res.cloudinary.com/da2ahu3jv/image/upload/v1797502167/programs/suc-manh-calisthenics-4-tuan.jpg',
    imagePublicId: 'programs/suc-manh-calisthenics-4-tuan',
    description:
      'Giáo án upper/lower 4 buổi/tuần dành cho người đã quen bài bản, dựa trên các bậc tiến bộ của Recommended Routine: chống đẩy kim cương, đẩy vai kiểu Pike, squat Bulgaria và squat bật.',
    goals: ['Tăng cơ', 'Sức mạnh toàn thân'],
    totalDays: 28,
    durationWeeks: 4,
    durationPerSession: '40 min',
    caloriesPerSession: 400,
    difficulty: 'intermediate',
    sessionsPerWeek: 4,
    schedule: {
      Monday: [
        ['Push-up', 3, '12', 60],
        ['Diamond Push-up', 3, '8', 75],
        ['Pike Push-up', 3, '6', 75],
        ['Mountain Climber', 3, '20', 45],
        ['Sit-up', 3, '15', 45],
      ],
      Tuesday: [
        ['Bulgarian Split Squat', 3, '8', 75],
        ['Jump Squat', 3, '10', 75],
        ['Reverse Lunge', 3, '10', 75],
        ['Glute Bridge', 3, '15', 60],
        ['High Knees', 3, '30', 30],
      ],
      Friday: [
        ['Push-up', 3, '12', 60],
        ['Diamond Push-up', 3, '10', 75],
        ['Pike Push-up', 3, '8', 75],
        ['Sit-up', 3, '15', 45],
        ['Mountain Climber', 3, '24', 45],
      ],
      Saturday: [
        ['Bulgarian Split Squat', 3, '10', 75],
        ['Squat', 3, '15', 60],
        ['Jump Squat', 3, '12', 75],
        ['Glute Bridge', 3, '15', 60],
        ['Jumping Jack', 3, '30', 30],
      ],
    },
  },
];

async function syncKnowledge(planId) {
  const url = process.env.N8N_KNOWLEDGE_WEBHOOK_URL?.trim();
  if (!url) return 'skip (no webhook)';
  const headers = { 'Content-Type': 'application/json' };
  const token = process.env.N8N_KNOWLEDGE_TOKEN?.trim();
  if (token) headers['X-FitVision-Token'] = token;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'upsert', type: 'program', id: planId }),
      signal: AbortSignal.timeout(15000),
    });
    return `HTTP ${res.status}`;
  } catch (error) {
    return `failed: ${error.message}`;
  }
}

async function main() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'fitvision',
    ssl:
      process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });
  await client.connect();

  try {
    const admin = await client.query(
      `SELECT id FROM accounts WHERE role = 'admin' ORDER BY created_at LIMIT 1`,
    );
    if (!admin.rows.length) {
      throw new Error('Không tìm thấy tài khoản admin để gán created_by');
    }
    const adminId = admin.rows[0].id;

    const normalizeName = (value) =>
      value
        .trim()
        .toLowerCase()
        .replace(/[-\s]+/g, ' ');

    // Nạp toàn bộ bài tập hiện có để tra theo tên (không phân biệt hoa/thường,
    // dấu gạch nối hay khoảng trắng — DB có cả bản cũ "push up" và "Knee Push-up").
    const exRows = await client.query(
      'SELECT id, name FROM exercises ORDER BY created_at',
    );
    const exerciseIds = new Map();
    for (const row of exRows.rows) {
      const key = normalizeName(row.name);
      if (!exerciseIds.has(key)) exerciseIds.set(key, row.id);
    }

    const syncedIds = [];

    for (const program of PROGRAMS) {
      // Kiểm tra đủ bài tập trước khi mở transaction.
      for (const [day, items] of Object.entries(program.schedule)) {
        for (const [name] of items) {
          if (!exerciseIds.has(normalizeName(name))) {
            throw new Error(
              `Thiếu bài tập "${name}" (${day}) cho chương trình "${program.name}"`,
            );
          }
        }
      }

      await client.query('BEGIN');
      try {
        const existing = await client.query(
          'SELECT id FROM workout_plans WHERE lower(name) = lower($1) LIMIT 1',
          [program.name],
        );
        let planId;

        if (existing.rows.length) {
          planId = existing.rows[0].id;
          await client.query(
            `UPDATE workout_plans SET
               description = $2,
               goals = $3,
               total_days = $4,
               duration_weeks = $5,
               duration_per_session = $6,
               calories_per_session = $7,
               difficulty = $8,
               sessions_per_week = $9,
               is_premium = false,
               price = 0,
               ai_monitoring_fee = 4.99,
               image_url = $11,
               image_public_id = $12,
               updated_by = $10,
               updated_at = now()
             WHERE id = $1`,
            [
              planId,
              program.description,
              program.goals,
              program.totalDays,
              program.durationWeeks,
              program.durationPerSession,
              program.caloriesPerSession,
              program.difficulty,
              program.sessionsPerWeek,
              adminId,
              program.imageUrl,
              program.imagePublicId,
            ],
          );
          await client.query('DELETE FROM plan_exercises WHERE plan_id = $1', [
            planId,
          ]);
          console.log(`update ${program.name} -> ${planId}`);
        } else {
          const inserted = await client.query(
            `INSERT INTO workout_plans
               (name, description, goals, total_days, duration_weeks,
                duration_per_session, calories_per_session, difficulty,
                sessions_per_week, is_premium, price, ai_monitoring_fee,
                created_by, image_url, image_public_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false, 0, 4.99, $10, $11, $12)
             RETURNING id`,
            [
              program.name,
              program.description,
              program.goals,
              program.totalDays,
              program.durationWeeks,
              program.durationPerSession,
              program.caloriesPerSession,
              program.difficulty,
              program.sessionsPerWeek,
              adminId,
              program.imageUrl,
              program.imagePublicId,
            ],
          );
          planId = inserted.rows[0].id;
          console.log(`create ${program.name} -> ${planId}`);
        }

        let total = 0;
        for (const day of [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ]) {
          const items = program.schedule[day] || [];
          for (const [index, item] of items.entries()) {
            const [name, sets, reps, restTime] = item;
            const exerciseId = exerciseIds.get(normalizeName(name));
            await client.query(
              `INSERT INTO plan_exercises
                 (plan_id, exercise_id, day_of_week, sort_order, sets, reps,
                  rest_time, created_by)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                planId,
                exerciseId,
                day,
                index + 1,
                sets,
                reps,
                restTime,
                adminId,
              ],
            );
            total += 1;
          }
        }

        await client.query('COMMIT');
        syncedIds.push({ name: program.name, id: planId });
        console.log(`  schedule: ${total} bài`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }

    for (const item of syncedIds) {
      const result = await syncKnowledge(item.id);
      console.log(`sync ${item.name}: ${result}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
