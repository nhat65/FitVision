/**
 * Seed danh mục bài tập bodyweight (không dụng cụ) + lộ trình 4 tuần.
 *
 * Chạy: npm run seed:bodyweight
 * Idempotent: bài tập được tìm theo tên (không phân biệt hoa/thường, có alias);
 * lộ trình cùng tên sẽ được cập nhật lại metadata + lịch tập thay vì nhân bản.
 */
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const PROGRAM_NAME = 'Nền tảng Bodyweight (28 ngày)';

const EXERCISES = [
  {
    name: 'Knee Push-up',
    aliases: ['knee push-up', 'knee push up', 'knee pushup'],
    muscleGroup: 'Chest & Triceps',
    difficulty: 'beginner',
    description:
      'Biến thể chống đẩy quỳ gối, giảm tải cho vai và cổ tay, phù hợp người mới bắt đầu.',
    instructions:
      'Quỳ gối, hai tay rộng hơn vai. Hạ ngực gần sàn rồi đẩy lên, giữ thân thẳng từ đầu đến gối. Không để hông võng xuống.',
  },
  {
    name: 'Reverse Lunge',
    aliases: ['reverse lunge', 'lunge', 'split squat'],
    muscleGroup: 'Legs & Glutes',
    difficulty: 'beginner',
    description:
      'Chùng chân lùi giúp tập đùi trước, mông và cải thiện thăng bằng mà không cần tạ.',
    instructions:
      'Đứng thẳng, bước lùi một chân và hạ gối sau gần sàn. Giữ thân thẳng, đẩy qua gót chân trước để đứng lên. Đổi chân mỗi lần.',
  },
  {
    name: 'Glute Bridge',
    aliases: ['glute bridge', 'bridge', 'hip bridge'],
    muscleGroup: 'Glutes & Core',
    difficulty: 'beginner',
    description:
      'Cầu hông nằm ngửa kích hoạt mông và cơ lưng dưới, an toàn cho người mới.',
    instructions:
      'Nằm ngửa, gối gập, bàn chân đặt sàn. Siết mông nâng hông tạo đường thẳng vai–hông–gối, giữ 1 nhịp rồi hạ chậm.',
  },
  {
    name: 'Sit-up',
    aliases: ['sit-up', 'situp', 'sit up', 'crunch'],
    muscleGroup: 'Core',
    difficulty: 'beginner',
    description:
      'Gập bụng cơ bản cho vùng bụng trên và cơ gấp hông.',
    instructions:
      'Nằm ngửa, gối gập, bàn chân đặt sàn. Dùng cơ bụng nâng thân lên, tay để nhẹ hai bên đầu và không kéo cổ. Hạ xuống chậm.',
  },
  {
    name: 'Mountain Climber',
    aliases: ['mountain climber', 'mountain-climber'],
    muscleGroup: 'Core & Cardio',
    difficulty: 'intermediate',
    description:
      'Leo núi tại chỗ giúp tăng nhịp tim, đốt calo và tăng sức bền lõi.',
    instructions:
      'Tư thế plank cao, vai trên cổ tay. Luân phiên kéo gối về phía ngực, giữ hông thấp và thân ổn định, không nhấp nhô.',
  },
  {
    name: 'High Knees',
    aliases: ['high knees', 'high-knees', 'high knee'],
    muscleGroup: 'Cardio & Legs',
    difficulty: 'beginner',
    description:
      'Nâng gối tại chỗ tăng nhịp tim, phối hợp chân và khởi động nhanh.',
    instructions:
      'Chạy tại chỗ, nâng gối lên ngang hông. Tiếp đất nhẹ bằng mũi chân, giữ thân thẳng và đánh tay tự nhiên.',
  },
  {
    name: 'Jumping Jack',
    aliases: ['jumping jack', 'jumping-jack', 'jumping jacks'],
    muscleGroup: 'Full Body & Cardio',
    difficulty: 'beginner',
    description:
      'Nhảy dang tay chân khởi động toàn thân, tăng nhịp tim và phối hợp động tác.',
    instructions:
      'Từ tư thế đứng, bật nhảy dang chân đồng thời đưa tay qua đầu, rồi bật về tư thế ban đầu. Tiếp đất nhẹ bằng mũi chân.',
  },
  {
    name: 'Jump Squat',
    aliases: ['jump squat', 'jump-squat', 'squat jump'],
    muscleGroup: 'Legs & Glutes',
    difficulty: 'intermediate',
    description:
      'Squat bật nhảy tăng sức mạnh chân, công suất và khả năng bật cao.',
    instructions:
      'Squat xuống, bật mạnh lên cao. Tiếp đất nhẹ bằng mũi chân và vào ngay squat tiếp theo. Giữ gối hướng theo mũi chân.',
  },
  {
    name: 'Push-up',
    aliases: ['push up', 'push-up', 'pushup'],
    muscleGroup: 'Chest & Triceps',
    difficulty: 'beginner',
    description:
      'Chống đẩy cơ bản cho ngực, vai sau và tay sau, dùng trọng lượng cơ thể.',
    instructions:
      'Tư thế plank cao, hai tay rộng hơn vai. Hạ ngực gần sàn rồi đẩy lên, giữ thân thẳng và siết bụng suốt động tác.',
  },
  {
    name: 'Squat',
    aliases: ['squat', 'bodyweight squat', 'air squat'],
    muscleGroup: 'Legs & Glutes',
    difficulty: 'beginner',
    description:
      'Squat trọng lượng cơ thể cho đùi trước, mông và khả năng ngồi xuống an toàn.',
    instructions:
      'Đứng hai chân rộng bằng vai, mũi chân hơi xoay ra. Hạ hông ra sau như ngồi ghế, gối hướng theo mũi chân, đẩy gót chân đứng lên.',
  },
  {
    name: 'Diamond Push-up',
    aliases: ['diamond push-up', 'diamond push up', 'close grip push-up'],
    muscleGroup: 'Chest & Triceps',
    difficulty: 'intermediate',
    description:
      'Chống đẩy hẹp tay tập trung vào tay sau và ngực trong, tăng độ khó so với chống đẩy thường.',
    instructions:
      'Tư thế plank cao, hai bàn tay chụm thành hình kim cương dưới ngực. Hạ ngực gần tay rồi đẩy lên, giữ khuỷu tay sát thân và lõi siết chặt.',
  },
  {
    name: 'Pike Push-up',
    aliases: ['pike push-up', 'pike push up', 'shoulder push-up'],
    muscleGroup: 'Shoulders & Triceps',
    difficulty: 'intermediate',
    description:
      'Chống đẩy tư thế chữ V tập vai trước và tay sau, chuẩn bị cho động tác đẩy qua đầu.',
    instructions:
      'Từ plank, đẩy hông lên cao tạo hình chữ V, tay rộng bằng vai. Hạ đỉnh đầu về phía sàn giữa hai tay rồi đẩy lên, giữ chân thẳng nếu được.',
  },
  {
    name: 'Bulgarian Split Squat',
    aliases: [
      'bulgarian split squat',
      'bulgarian squat',
      'rear foot elevated split squat',
    ],
    muscleGroup: 'Legs & Glutes',
    difficulty: 'intermediate',
    description:
      'Squat một chân với bàn chân sau kê cao, tăng tải cho đùi trước và mông, cải thiện thăng bằng.',
    instructions:
      'Đặt mu bàn chân sau lên ghế hoặc bậc thấp, chân trước bước tới. Hạ gối sau gần sàn, giữ thân thẳng rồi đẩy qua gót chân trước để đứng lên. Đổi chân.',
  },
  {
    name: 'Plank',
    aliases: ['plank', 'forearm plank', 'front plank'],
    muscleGroup: 'Core',
    difficulty: 'beginner',
    description:
      'Giữ tĩnh tư thế plank giúp tăng sức bền lõi, ổn định cột sống và cải thiện tư thế.',
    instructions:
      'Tì cẳng tay xuống sàn, khuỷu tay dưới vai, mũi chân chống. Giữ thân thẳng từ đầu đến gót, siết bụng và mông, thở đều, không võng lưng.',
  },
  {
    name: 'Bird Dog',
    aliases: ['bird dog', 'bird-dog', 'quadruped'],
    muscleGroup: 'Core & Back',
    difficulty: 'beginner',
    description:
      'Động tác đối diện tay chân giúp ổn định lõi, tập cơ lưng và cải thiện thăng bằng.',
    instructions:
      'Quỳ bốn điểm tựa, lưng phẳng. Duỗi một tay ra trước và chân đối diện ra sau, giữ hông ngang và lưng không võng. Giữ 2 nhịp rồi đổi bên.',
  },
  {
    name: 'Superman',
    aliases: ['superman', 'superman hold', 'superman exercise'],
    muscleGroup: 'Back & Glutes',
    difficulty: 'beginner',
    description:
      'Động tác duỗi lưng nằm sấp giúp tăng sức mạnh cơ lưng dưới, mông và chuỗi sau, hỗ trợ tư thế và giảm đau lưng.',
    instructions:
      'Nằm sấp, hai tay duỗi ra trước, hai chân duỗi thẳng. Siết bụng, mông và đồng thời nâng tay, ngực và chân lên vài centimet, mắt nhìn xuống sàn để giữ cổ trung lập. Giữ 2–3 giây rồi hạ chậm có kiểm soát.',
  },
  {
    name: 'Dead Bug',
    aliases: ['dead bug', 'dead-bug', 'deadbug'],
    muscleGroup: 'Core',
    difficulty: 'beginner',
    description:
      'Bài tập ổn định lõi ở tư thế nằm ngửa, giúp kiểm soát vùng bụng sâu và bảo vệ lưng dưới tốt hơn sit-up.',
    instructions:
      'Nằm ngửa, hai tay hướng lên trần, gối gập 90 độ sao cho cẳng chân song song mặt sàn. Áp lưng dưới xuống sàn, thở ra và duỗi chéo một tay ra sau đầu cùng chân đối diện gần sàn. Giữ lưng không võng, thu về rồi đổi bên.',
  },
  {
    name: 'Wall Sit',
    aliases: ['wall sit', 'wall-sit', 'wall squat'],
    muscleGroup: 'Legs & Glutes',
    difficulty: 'beginner',
    description:
      'Giữ tư thế ngồi tựa tường giúp tăng sức bền cơ đùi trước, mông và cơ lõi mà không cần dụng cụ.',
    instructions:
      'Dựa lưng sát tường, hai chân rộng bằng vai, bàn chân cách tường khoảng một bước. Hạ hông đến khi đùi song song mặt sàn, gối khoảng 90 độ và hướng theo mũi chân. Giữ lưng sát tường, siết bụng, thở đều trong thời gian khuyến nghị.',
  },
  {
    name: 'Bear Crawl',
    aliases: ['bear crawl', 'bear-crawl', 'bear crawl exercise'],
    muscleGroup: 'Full Body & Core',
    difficulty: 'intermediate',
    description:
      'Bò gấu bốn điểm tựa giúp tăng sức mạnh toàn thân, ổn định vai và lõi, cải thiện phối hợp khi di chuyển.',
    instructions:
      'Quỳ bốn điểm tựa, tay dưới vai, gối dưới hông. Nhấc gối cách sàn vài centimet, lưng phẳng. Di chuyển chéo tay trái – chân phải rồi tay phải – chân trái thật chậm, giữ hông ngang, không để lưng võng.',
  },
  {
    name: 'Burpee',
    aliases: ['burpee', 'burpees', 'burpee exercise'],
    muscleGroup: 'Full Body & Cardio',
    difficulty: 'intermediate',
    description:
      'Chuỗi squat – plank – bật nhảy giúp tăng nhịp tim, đốt calo và rèn sức bền toàn thân.',
    instructions:
      'Đứng thẳng, hạ người thành squat và đặt hai tay xuống sàn. Bật chân ra sau thành plank cao (có thể chống đẩy nếu muốn), rồi bật chân về gần tay. Bật mạnh lên cao, tiếp đất nhẹ bằng mũi chân và vào ngay nhịp tiếp theo.',
  },
];

// Lịch tập lặp theo tuần: Thứ 2, 3, 5, 6 (4 buổi/tuần).
const SCHEDULE = [
  {
    day: 'Monday',
    items: [
      ['Push-up', 3, '10', 60],
      ['Knee Push-up', 3, '8', 60],
      ['Sit-up', 3, '12', 45],
    ],
  },
  {
    day: 'Tuesday',
    items: [
      ['Squat', 3, '12', 60],
      ['Reverse Lunge', 3, '10', 60],
      ['Glute Bridge', 3, '15', 45],
      ['Jump Squat', 3, '8', 60],
    ],
  },
  {
    day: 'Thursday',
    items: [
      ['Mountain Climber', 3, '20', 45],
      ['High Knees', 3, '20', 45],
      ['Jumping Jack', 3, '20', 30],
      ['Sit-up', 3, '12', 45],
    ],
  },
  {
    day: 'Friday',
    items: [
      ['Squat', 3, '12', 45],
      ['Push-up', 3, '10', 45],
      ['Reverse Lunge', 3, '10', 45],
      ['Glute Bridge', 3, '15', 30],
      ['Mountain Climber', 3, '20', 30],
      ['Jumping Jack', 3, '20', 30],
    ],
  },
];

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

    await client.query('BEGIN');

    const ids = new Map();
    for (const ex of EXERCISES) {
      const existing = await client.query(
        `SELECT id, name FROM exercises
         WHERE lower(name) = ANY($1::text[])
         ORDER BY created_at
         LIMIT 1`,
        [ex.aliases],
      );

      if (existing.rows.length) {
        ids.set(ex.name, existing.rows[0].id);
        // Chỉ bổ sung field còn trống, không ghi đè dữ liệu admin đã sửa.
        await client.query(
          `UPDATE exercises SET
             description = COALESCE(description, $2),
             muscle_group = COALESCE(muscle_group, $3),
             difficulty = COALESCE(difficulty, $4),
             instructions = COALESCE(instructions, $5),
             updated_at = now()
           WHERE id = $1`,
          [
            existing.rows[0].id,
            ex.description,
            ex.muscleGroup,
            ex.difficulty,
            ex.instructions,
          ],
        );
        console.log(`reuse  ${existing.rows[0].name} -> ${existing.rows[0].id}`);
        continue;
      }

      const inserted = await client.query(
        `INSERT INTO exercises
           (name, description, muscle_group, difficulty, instructions, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          ex.name,
          ex.description,
          ex.muscleGroup,
          ex.difficulty,
          ex.instructions,
          adminId,
        ],
      );
      ids.set(ex.name, inserted.rows[0].id);
      console.log(`create ${ex.name} -> ${inserted.rows[0].id}`);
    }

    const planValues = [
      PROGRAM_NAME,
      'Lộ trình 4 tuần không dụng cụ với 4 buổi mỗi tuần: đẩy, chân, lõi + cardio và circuit toàn thân. Mọi bài đều dùng trọng lượng cơ thể và được AI Coach đếm số lần theo thời gian thực.',
      ['Giảm mỡ', 'Sức mạnh toàn thân', 'Sức bền'],
      28,
      4,
      '30 min',
      280,
      false,
      'beginner',
      4,
      adminId,
      'https://res.cloudinary.com/da2ahu3jv/image/upload/v1796280991/programs/qqkgwcv8q56etmxjha1s.jpg',
    ];

    const existingPlan = await client.query(
      'SELECT id FROM workout_plans WHERE name = $1 LIMIT 1',
      [PROGRAM_NAME],
    );

    let planId;
    if (existingPlan.rows.length) {
      planId = existingPlan.rows[0].id;
      await client.query(
        `UPDATE workout_plans SET
           description = $2,
           goals = $3,
           total_days = $4,
           duration_weeks = $5,
           duration_per_session = $6,
           calories_per_session = $7,
           is_premium = $8,
           difficulty = $9,
           sessions_per_week = $10,
           updated_by = $11,
           image_url = $12,
           updated_at = now()
         WHERE id = $1`,
        [planId, ...planValues.slice(1, 10), adminId, planValues[11]],
      );
      await client.query('DELETE FROM plan_exercises WHERE plan_id = $1', [
        planId,
      ]);
      console.log(`update plan ${PROGRAM_NAME} -> ${planId}`);
    } else {
      const inserted = await client.query(
        `INSERT INTO workout_plans
           (name, description, goals, total_days, duration_weeks,
            duration_per_session, calories_per_session, is_premium,
            difficulty, sessions_per_week, created_by, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id`,
        planValues,
      );
      planId = inserted.rows[0].id;
      console.log(`create plan ${PROGRAM_NAME} -> ${planId}`);
    }

    let orderTotal = 0;
    for (const day of SCHEDULE) {
      for (const [index, item] of day.items.entries()) {
        const [name, sets, reps, restTime] = item;
        const exerciseId = ids.get(name);
        if (!exerciseId) throw new Error(`Thiếu exercise id cho ${name}`);
        await client.query(
          `INSERT INTO plan_exercises
             (plan_id, exercise_id, day_of_week, sort_order, sets, reps,
              rest_time, created_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [planId, exerciseId, day.day, index + 1, sets, reps, restTime, adminId],
        );
        orderTotal += 1;
      }
    }

    await client.query('COMMIT');
    console.log(`\nDone: ${orderTotal} plan exercises, plan id = ${planId}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
