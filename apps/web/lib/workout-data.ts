export type DifficultyLevel = "beginner" | "intermediate" | "advanced"

export interface Exercise {
  id: string
  name: string
  description: string
  muscleGroups: string[]
  difficulty: DifficultyLevel
  instructions: string[]
  reps?: string
  sets?: number
  duration?: string
  restTime: number // seconds
  videoUrl?: string
  thumbnailUrl?: string
}

export interface DayWorkout {
  day: number
  name: string
  exercises: Exercise[]
  isRestDay?: boolean
  focusArea?: string
}

export interface WorkoutProgram {
  id: string
  name: string
  description: string
  difficulty: DifficultyLevel
  totalDays: number
  durationPerSession: string
  caloriesPerSession: number
  schedule: DayWorkout[]
  category: "strength" | "cardio" | "flexibility" | "full-body"
  imageUrl?: string
  goals: string[]
  isPremium?: boolean
  price?: number
  aiMonitoringFee?: number
}

export const exercises: Exercise[] = [
  {
    id: "push-up",
    name: "Chống đẩy",
    description: "Bài tập cơ bản cho ngực, vai và tay sau",
    muscleGroups: ["Ngực", "Vai", "Tay sau"],
    difficulty: "beginner",
    instructions: [
      "Nằm sấp, hai tay rộng hơn vai",
      "Giữ thân thẳng từ đầu đến gót chân",
      "Hạ người xuống đến khi ngực gần chạm sàn",
      "Đẩy người lên về tư thế ban đầu",
    ],
    reps: "10-15",
    sets: 3,
    restTime: 60,
  },
  {
    id: "squat",
    name: "Squat",
    description: "Bài tập cơ bản cho chân và mông",
    muscleGroups: ["Đùi trước", "Mông", "Cơ lõi"],
    difficulty: "beginner",
    instructions: [
      "Đứng hai chân rộng bằng vai",
      "Hạ người như ngồi xuống ghế, giữ lưng thẳng",
      "Đầu gối không vượt quá mũi chân",
      "Đẩy người lên về tư thế ban đầu",
    ],
    reps: "15-20",
    sets: 3,
    restTime: 60,
  },
  {
    id: "plank",
    name: "Plank",
    description: "Bài tập cơ lõi giúp tăng sức mạnh vùng bụng",
    muscleGroups: ["Cơ lõi", "Vai", "Lưng"],
    difficulty: "beginner",
    instructions: [
      "Nằm sấp, chống người trên hai tay hoặc cẳng tay",
      "Giữ thân thẳng từ đầu đến gót chân",
      "Siết chặt cơ bụng",
      "Giữ tư thế trong thời gian quy định",
    ],
    duration: "30-60 seconds",
    sets: 3,
    restTime: 45,
  },
  {
    id: "burpee",
    name: "Burpee",
    description: "Bài tập toàn thân đốt cháy nhiều calo",
    muscleGroups: ["Toàn thân"],
    difficulty: "intermediate",
    instructions: [
      "Đứng thẳng, sau đó hạ người xuống squat",
      "Đặt tay xuống sàn, bật chân về tư thế chống đẩy",
      "Thực hiện một lần chống đẩy",
      "Bật chân về trước rồi nhảy cao",
    ],
    reps: "8-12",
    sets: 3,
    restTime: 90,
  },
  {
    id: "lunge",
    name: "Chùng chân",
    description: "Bài tập chân giúp cải thiện thăng bằng",
    muscleGroups: ["Đùi trước", "Mông", "Đùi sau"],
    difficulty: "beginner",
    instructions: [
      "Đứng thẳng, bước một chân về phía trước",
      "Hạ người đến khi đầu gối sau gần chạm sàn",
      "Đầu gối trước không vượt quá mũi chân",
      "Đẩy người lên và đổi chân",
    ],
    reps: "10 lần mỗi chân",
    sets: 3,
    restTime: 60,
  },
  {
    id: "mountain-climber",
    name: "Leo núi",
    description: "Bài tập cardio kết hợp với cơ lõi",
    muscleGroups: ["Cơ lõi", "Vai", "Chân"],
    difficulty: "intermediate",
    instructions: [
      "Bắt đầu ở tư thế chống đẩy",
      "Kéo đầu gối phải về phía ngực",
      "Nhanh chóng đổi chân, kéo đầu gối trái lên",
      "Tiếp tục luân phiên nhanh như chạy tại chỗ",
    ],
    duration: "30-45 seconds",
    sets: 3,
    restTime: 60,
  },
  {
    id: "diamond-pushup",
    name: "Chống đẩy kim cương",
    description: "Bài tập nâng cao cho tay sau",
    muscleGroups: ["Tay sau", "Ngực", "Vai"],
    difficulty: "intermediate",
    instructions: [
      "Tư thế chống đẩy với hai tay tạo hình kim cương",
      "Hạ người, giữ khuỷu tay sát thân",
      "Đẩy người lên về tư thế ban đầu",
      "Siết cơ lõi trong suốt bài tập",
    ],
    reps: "8-12",
    sets: 3,
    restTime: 75,
  },
  {
    id: "pistol-squat",
    name: "Squat một chân",
    description: "Squat một chân, bài tập nâng cao",
    muscleGroups: ["Đùi trước", "Mông", "Cơ lõi"],
    difficulty: "advanced",
    instructions: [
      "Đứng trên một chân, chân còn lại duỗi thẳng về trước",
      "Từ từ hạ người, giữ lưng thẳng",
      "Hạ xuống thấp nhất có thể",
      "Đẩy người lên bằng một chân",
    ],
    reps: "5-8 lần mỗi chân",
    sets: 3,
    restTime: 90,
  },
  {
    id: "handstand-pushup",
    name: "Chống đẩy trồng chuối",
    description: "Bài tập rất nâng cao cho vai và tay",
    muscleGroups: ["Vai", "Tay sau", "Cơ lõi"],
    difficulty: "advanced",
    instructions: [
      "Trồng chuối dựa lưng vào tường",
      "Hạ đầu gần chạm sàn",
      "Đẩy người lên về tư thế ban đầu",
      "Siết cơ lõi để giữ thăng bằng",
    ],
    reps: "3-8",
    sets: 3,
    restTime: 120,
  },
  {
    id: "jump-squat",
    name: "Nhảy squat",
    description: "Squat kết hợp nhảy, tăng sức bùng nổ",
    muscleGroups: ["Đùi trước", "Mông", "Bắp chân"],
    difficulty: "intermediate",
    instructions: [
      "Thực hiện squat thông thường",
      "Khi đứng lên, dùng lực bật nhảy cao",
      "Tiếp đất nhẹ nhàng với đầu gối hơi gập",
      "Thực hiện ngay lần tiếp theo",
    ],
    reps: "12-15",
    sets: 3,
    restTime: 75,
  },
  {
    id: "glute-bridge",
    name: "Cầu hông",
    description: "Tăng sức mạnh mông và lưng dưới",
    muscleGroups: ["Mông", "Đùi sau", "Cơ lõi"],
    difficulty: "beginner",
    instructions: [
      "Nằm ngửa, gối gập, bàn chân đặt phẳng trên sàn",
      "Siết mông và nâng hông lên",
      "Giữ ở đỉnh 2 giây",
      "Hạ người xuống chậm rãi",
    ],
    reps: "15-20",
    sets: 3,
    restTime: 45,
  },
  {
    id: "superman",
    name: "Superman",
    description: "Tăng sức mạnh lưng dưới và chuỗi sau",
    muscleGroups: ["Lưng dưới", "Mông", "Vai"],
    difficulty: "beginner",
    instructions: [
      "Nằm sấp, hai tay duỗi về phía trước",
      "Nâng tay, ngực và chân lên khỏi sàn",
      "Giữ trong 2-3 giây",
      "Hạ người xuống có kiểm soát",
    ],
    reps: "10-15",
    sets: 3,
    restTime: 45,
  },
]

// Helper function to generate 30-day schedule
function generateSchedule(
  exercises: Exercise[],
  focusAreas: string[],
  restDays: number[] = [7, 14, 21, 28]
): DayWorkout[] {
  const schedule: DayWorkout[] = []
  
  for (let day = 1; day <= 30; day++) {
    if (restDays.includes(day)) {
      schedule.push({
        day,
        name: "Ngày nghỉ",
        exercises: [],
        isRestDay: true,
      })
    } else {
      const focusIndex = (day - 1) % focusAreas.length
      const focusArea = focusAreas[focusIndex]
      const dayExercises = exercises.filter(
        (e, i) => i % focusAreas.length === focusIndex || e.muscleGroups.includes("Toàn thân") || e.muscleGroups.includes("Cơ lõi")
      ).slice(0, 4)
      
      schedule.push({
        day,
        name: `Ngày ${day} - ${focusArea}`,
        exercises: dayExercises,
        focusArea,
      })
    }
  }
  
  return schedule
}

export const workoutPrograms: WorkoutProgram[] = [
  {
    id: "beginner-full-body-30",
    name: "Nền tảng cho người mới (30 ngày)",
    description: "Chương trình 30 ngày dành cho người mới bắt đầu. Xây dựng nền tảng thể lực vững chắc với các bài tập trọng lượng cơ thể tăng dần. Phù hợp với người mới bắt đầu tập luyện.",
    difficulty: "beginner",
    totalDays: 30,
    durationPerSession: "20-25 min",
    caloriesPerSession: 150,
    category: "full-body",
    goals: [
      "Xây dựng sức mạnh cơ bản",
      "Học kỹ thuật đúng",
      "Tạo thói quen tập luyện",
      "Cải thiện độ dẻo dai",
    ],
    schedule: generateSchedule(
      [
        exercises.find(e => e.id === "squat")!,
        exercises.find(e => e.id === "push-up")!,
        exercises.find(e => e.id === "lunge")!,
        exercises.find(e => e.id === "plank")!,
        exercises.find(e => e.id === "glute-bridge")!,
        exercises.find(e => e.id === "superman")!,
      ],
      ["Thân dưới", "Thân trên", "Cơ lõi & Thăng bằng"]
    ),
  },
  {
    id: "hiit-cardio-30",
    name: "HIIT đốt mỡ (30 ngày)",
    description: "Chương trình tập HIIT cường độ cao giúp tối đa hoá đốt mỡ trong 30 ngày. Buổi tập ngắn nhưng cường độ cao, tăng trao đổi chất và cải thiện sức khoẻ tim mạch.",
    difficulty: "intermediate",
    totalDays: 30,
    durationPerSession: "15-20 min",
    caloriesPerSession: 250,
    category: "cardio",
    goals: [
      "Đốt mỡ hiệu quả",
      "Tăng trao đổi chất",
      "Cải thiện sức bền",
      "Tăng năng lượng",
    ],
    schedule: generateSchedule(
      [
        exercises.find(e => e.id === "burpee")!,
        exercises.find(e => e.id === "mountain-climber")!,
        exercises.find(e => e.id === "jump-squat")!,
        exercises.find(e => e.id === "squat")!,
        exercises.find(e => e.id === "plank")!,
        exercises.find(e => e.id === "lunge")!,
      ],
      ["HIIT toàn thân", "HIIT thân dưới", "HIIT cơ lõi"],
      [7, 14, 21, 28]
    ),
  },
  {
    id: "upper-body-30",
    name: "Sức mạnh thân trên (30 ngày)",
    description: "Tập trung phát triển cơ ngực, vai và tay với các bài tập trọng lượng cơ thể tăng dần. Xây dựng phần thân trên khoẻ và săn chắc chỉ trong 30 ngày.",
    difficulty: "intermediate",
    totalDays: 30,
    durationPerSession: "25-30 min",
    caloriesPerSession: 180,
    category: "strength",
    goals: [
      "Xây dựng sức mạnh thân trên",
      "Cải thiện khả năng chống đẩy",
      "Định hình cơ tay",
      "Tăng sức mạnh vai",
    ],
    schedule: generateSchedule(
      [
        exercises.find(e => e.id === "push-up")!,
        exercises.find(e => e.id === "diamond-pushup")!,
        exercises.find(e => e.id === "plank")!,
        exercises.find(e => e.id === "mountain-climber")!,
        exercises.find(e => e.id === "superman")!,
      ],
      ["Trọng tâm ngực", "Trọng tâm tay sau", "Vai & Cơ lõi"],
      [7, 14, 21, 28]
    ),
  },
  {
    id: "lower-body-30",
    name: "Sức mạnh thân dưới (30 ngày)",
    description: "Chương trình tập trung vào chân và mông, tăng sức mạnh, sức bật và sức bền. Thay đổi phần thân dưới với nguyên tắc tăng tải dần.",
    difficulty: "intermediate",
    totalDays: 30,
    durationPerSession: "25-30 min",
    caloriesPerSession: 220,
    category: "strength",
    goals: [
      "Xây dựng sức mạnh chân",
      "Săn chắc cơ mông",
      "Cải thiện sức bật",
      "Tăng khả năng thăng bằng",
    ],
    schedule: generateSchedule(
      [
        exercises.find(e => e.id === "squat")!,
        exercises.find(e => e.id === "lunge")!,
        exercises.find(e => e.id === "jump-squat")!,
        exercises.find(e => e.id === "glute-bridge")!,
        exercises.find(e => e.id === "plank")!,
      ],
      ["Trọng tâm đùi trước", "Trọng tâm mông", "Sức mạnh & Bùng nổ"],
      [7, 14, 21, 28]
    ),
  },
  {
    id: "advanced-calisthenics-30",
    name: "Calisthenics nâng cao (30 ngày)",
    description: "Thử thách bản thân với chương trình nâng cao 30 ngày. Dành cho người đã có nền tảng thể lực tốt và muốn chinh phục các động tác trọng lượng cơ thể khó.",
    difficulty: "advanced",
    totalDays: 30,
    durationPerSession: "35-45 min",
    caloriesPerSession: 300,
    category: "strength",
    goals: [
      "Chinh phục động tác nâng cao",
      "Xây dựng sức mạnh chức năng",
      "Cải thiện khả năng kiểm soát cơ thể",
      "Đạt kỹ năng mới",
    ],
    schedule: generateSchedule(
      [
        exercises.find(e => e.id === "pistol-squat")!,
        exercises.find(e => e.id === "handstand-pushup")!,
        exercises.find(e => e.id === "diamond-pushup")!,
        exercises.find(e => e.id === "burpee")!,
        exercises.find(e => e.id === "jump-squat")!,
        exercises.find(e => e.id === "plank")!,
      ],
      ["Kỹ năng", "Sức mạnh", "Sức mạnh & Thể lực"],
      [7, 14, 21, 28]
    ),
  },
  {
    id: "core-crusher-30",
    name: "Cơ lõi săn chắc (30 ngày)",
    description: "Chương trình tập trung vào cơ lõi giúp tăng sức mạnh bụng, cơ liên sườn và lưng dưới. Xây dựng nền tảng vững chắc cho mọi bài tập khác.",
    difficulty: "intermediate",
    totalDays: 30,
    durationPerSession: "20-25 min",
    caloriesPerSession: 160,
    category: "strength",
    goals: [
      "Tăng sức mạnh cơ lõi",
      "Cải thiện tư thế",
      "Có cơ bụng rõ nét",
      "Giảm đau lưng",
    ],
    schedule: generateSchedule(
      [
        exercises.find(e => e.id === "plank")!,
        exercises.find(e => e.id === "mountain-climber")!,
        exercises.find(e => e.id === "superman")!,
        exercises.find(e => e.id === "glute-bridge")!,
        exercises.find(e => e.id === "burpee")!,
      ],
      ["Cơ lõi trước", "Cơ lõi xoay", "Chuỗi sau"],
      [7, 14, 21, 28]
    ),
  },
]

export const difficultyColors: Record<DifficultyLevel, string> = {
  beginner: "bg-success/15 text-success border-success/30",
  intermediate: "bg-warning/15 text-warning border-warning/30",
  advanced: "bg-destructive/10 text-destructive border-destructive/30",
}

export const difficultyLabels: Record<DifficultyLevel, string> = {
  beginner: "Cơ bản",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
}
