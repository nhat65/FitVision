import type { Locale } from "@/lib/i18n";

/**
 * Email hỗ trợ công khai. Để `null` khi chưa có hộp thư thật: trang /contact
 * sẽ tự ẩn khối email thay vì hiển thị địa chỉ giả.
 * Khi có email, chỉ cần điền vào đây là toàn bộ trang Liên hệ + Điều khoản
 * + Quyền riêng tư hoạt động đúng.
 */
export const SUPPORT_EMAIL: string | null = null;

export type InfoLink = {
  label: string;
  href: string;
};

export type InfoSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  callout?: string;
  links?: InfoLink[];
};

export type InfoPageContent = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InfoSection[];
  note?: string;
};

export type InfoPageSlug =
  | "guide"
  | "faq"
  | "contact"
  | "about"
  | "blog"
  | "careers"
  | "terms"
  | "privacy";

export const infoPages: Record<
  InfoPageSlug,
  Record<Locale, InfoPageContent>
> = {
  guide: {
    vi: {
      eyebrow: "Hỗ trợ",
      title: "Hướng dẫn sử dụng FitVision",
      intro:
        "Từ lúc mở camera đến buổi tập đầu tiên chỉ mất khoảng 30 giây. Dưới đây là toàn bộ luồng, kèm cách xử lý khi AI không nhận ra bạn.",
      sections: [
        {
          heading: "1. Chuẩn bị chỗ tập",
          bullets: [
            "Đặt điện thoại hoặc laptop ngang tầm ngực, cách người 2–3 mét để thấy toàn thân.",
            "Quay nghiêng khoảng 30–45° so với hướng tập để AI đọc được góc gối và hông.",
            "Bật đèn phòng, tránh ngược sáng; nền càng tương phản với trang phục càng tốt.",
            "Mặc đồ ôm vừa người — quần áo rộng che khớp sẽ làm số rep sai.",
            "Dùng Chrome, Edge hoặc Safari bản mới. Camera chỉ mở được trên HTTPS hoặc localhost.",
          ],
        },
        {
          heading: "2. Chọn chương trình",
          paragraphs: [
            "Vào mục Bài tập để xem toàn bộ chương trình. Bộ lọc độ khó nằm ngay trên danh sách; mỗi thẻ cho biết số ngày, số buổi mỗi tuần, thời lượng và calo ước tính.",
          ],
          bullets: [
            "Chương trình miễn phí: bấm Tham gia ngay, không cần thanh toán.",
            "Chương trình premium: xem giá và phí giám sát AI trong hộp thoại trước khi thanh toán qua PayPal.",
            "Mở trang chi tiết để xem lịch từng tuần và mục tiêu trước khi quyết định.",
          ],
        },
        {
          heading: "3. Bắt đầu buổi tập",
          bullets: [
            "Mở chương trình đã tham gia, chọn ngày tập rồi bấm Bắt đầu.",
            "Cho phép trình duyệt dùng camera khi được hỏi.",
            "Đứng lùi lại đến khi thấy toàn thân trong khung hình.",
            "AI đếm rep theo góc khớp, nhắc nghỉ giữa hiệp và hiện số rep ngay trên màn hình.",
          ],
        },
        {
          heading: "4. Xem lại kết quả",
          paragraphs: [
            "Kết thúc buổi, số rep, thời gian và calo ước tính được lưu vào tài khoản. Trang Tiến độ tổng hợp theo tuần và 4 tuần gần nhất để bạn biết mình đang tập đều hay đang nghỉ quá lâu.",
          ],
          links: [{ label: "Mở trang Tiến độ", href: "/progress" }],
        },
        {
          heading: "5. Khi AI không nhận ra bạn",
          bullets: [
            "Kiểm tra biểu tượng camera trên thanh địa chỉ: quyền có thể đã bị chặn.",
            "Đóng ứng dụng khác đang dùng camera (Zoom, Meet, OBS).",
            "Tăng ánh sáng và tránh để cửa sổ ngược sáng ngay sau lưng.",
            "Lùi xa hơn hoặc hạ camera xuống để không cắt mất bàn chân.",
            "Tải lại trang nếu khung xương không hiện sau vài giây.",
          ],
        },
        {
          heading: "6. An toàn khi tập",
          callout:
            "FitVision không thay thế bác sĩ hay huấn luyện viên cá nhân. Dừng buổi tập nếu bạn thấy đau ngực, chóng mặt hoặc đau khớp bất thường.",
        },
      ],
    },
    en: {
      eyebrow: "Support",
      title: "Using FitVision",
      intro:
        "From opening the camera to your first session takes about 30 seconds. Here is the whole flow, plus what to do when the AI cannot see you.",
      sections: [
        {
          heading: "1. Set up your space",
          bullets: [
            "Place your phone or laptop at chest height, 2–3 metres away, so your whole body is visible.",
            "Angle the camera about 30–45° to your side so knee and hip angles are readable.",
            "Turn the room lights on and avoid backlight; a background that contrasts with your clothes helps.",
            "Wear fitted clothing — loose clothes hide joints and produce wrong rep counts.",
            "Use a recent Chrome, Edge or Safari. The camera only opens on HTTPS or localhost.",
          ],
        },
        {
          heading: "2. Pick a program",
          paragraphs: [
            "Open Workouts to see every program. The difficulty filter sits above the list; each card shows days, sessions per week, session length and estimated calories.",
          ],
          bullets: [
            "Free programs: press Join now, no payment needed.",
            "Premium programs: the price and AI monitoring fee appear in the dialog before you pay with PayPal.",
            "Open the detail page to check the week-by-week schedule and goals before deciding.",
          ],
        },
        {
          heading: "3. Start a session",
          bullets: [
            "Open a program you joined, choose a training day and press Start.",
            "Allow the browser to use your camera when prompted.",
            "Step back until your whole body fits in the frame.",
            "The AI counts reps from joint angles, calls rest between sets and shows the count live.",
          ],
        },
        {
          heading: "4. Review your results",
          paragraphs: [
            "When the session ends, reps, duration and estimated calories are saved to your account. Progress summarises this week and the last four weeks so you can tell whether you are consistent or resting too long.",
          ],
          links: [{ label: "Open Progress", href: "/progress" }],
        },
        {
          heading: "5. When the AI cannot see you",
          bullets: [
            "Check the camera icon in the address bar: permission may be blocked.",
            "Close other apps using the camera (Zoom, Meet, OBS).",
            "Add light and avoid a bright window directly behind you.",
            "Step further back or lower the camera so your feet are not cut off.",
            "Reload the page if the skeleton does not appear after a few seconds.",
          ],
        },
        {
          heading: "6. Training safely",
          callout:
            "FitVision is not a replacement for a doctor or a personal trainer. Stop the session if you feel chest pain, dizziness or unusual joint pain.",
        },
      ],
    },
  },

  faq: {
    vi: {
      eyebrow: "Hỗ trợ",
      title: "Câu hỏi thường gặp",
      intro:
        "Những câu hỏi hay gặp nhất về camera, cách đếm rep, gói premium và dữ liệu. Nếu chưa có câu trả lời, trợ lý AI ở góc phải màn hình luôn sẵn sàng.",
      sections: [
        {
          heading: "FitVision có cần dụng cụ gì không?",
          paragraphs: [
            "Chỉ cần điện thoại hoặc laptop có camera và một khoảng trống khoảng 2 mét. Các bài tập dùng trọng lượng cơ thể; không cần tạ, dây kháng lực hay thảm.",
          ],
        },
        {
          heading: "Camera có bị ghi lại hoặc gửi lên máy chủ không?",
          paragraphs: [
            "Không. Khung hình được xử lý ngay trên thiết bị bằng MediaPipe Pose; chỉ toạ độ khớp được dùng để đếm rep trong trình duyệt. Máy chủ chỉ nhận số rep, thời gian và calo ước tính khi bạn kết thúc buổi.",
          ],
          links: [{ label: "Đọc chính sách quyền riêng tư", href: "/privacy" }],
        },
        {
          heading: "Vì sao AI đếm thiếu rep?",
          paragraphs: [
            "Phần lớn trường hợp là do khung hình thiếu dữ liệu chứ không phải AI yếu: camera cắt mất bàn chân, quần áo rộng che gối/hông, ngược sáng hoặc đứng quá gần. Đặt máy cách 2–3 mét, ngang tầm ngực và quay nghiêng 30–45°.",
          ],
          links: [{ label: "Xem hướng dẫn đặt camera", href: "/guide" }],
        },
        {
          heading: "Vì sao buổi tập hiện 0 calo?",
          paragraphs: [
            "Calo là con số ước tính từ thời gian và chuyển động. Buổi rất ngắn (vài giây) hoặc không có dữ liệu khớp sẽ cho 0. Hãy xem đây là số tham khảo, không dùng để tính khẩu phần ăn.",
          ],
        },
        {
          heading: "Chương trình premium khác gì chương trình miễn phí?",
          paragraphs: [
            "Premium mở toàn bộ lịch tập và có giám sát AI. Giá chương trình và phí giám sát AI được hiển thị trước khi thanh toán qua PayPal; không có khoản nào bị cộng thêm sau đó.",
          ],
        },
        {
          heading: "Mất mạng thì có tập được không?",
          paragraphs: [
            "Trang cần mạng để tải chương trình, đăng nhập và lưu kết quả. Phần nhận diện tư thế chạy trên máy, nhưng nếu mất mạng giữa buổi, kết quả có thể không được lưu.",
          ],
        },
        {
          heading: "Đổi ngôn ngữ ở đâu?",
          paragraphs: [
            "Nút VI/EN ở góc phải header. Lựa chọn được lưu trên trình duyệt. Tên và mô tả chương trình giữ nguyên tiếng Việt vì đây là dữ liệu huấn luyện gốc.",
          ],
        },
        {
          heading: "Dữ liệu của tôi được lưu ở đâu?",
          paragraphs: [
            "Hồ sơ và kết quả tập nằm trên máy chủ FitVision; token đăng nhập và ngôn ngữ nằm trong localStorage của trình duyệt. Trang Quyền riêng tư liệt kê đầy đủ từng loại dữ liệu.",
          ],
          links: [{ label: "Xem Quyền riêng tư", href: "/privacy" }],
        },
      ],
    },
    en: {
      eyebrow: "Support",
      title: "Frequently asked questions",
      intro:
        "The most common questions about the camera, rep counting, premium plans and your data. If something is missing, the AI assistant in the corner is always available.",
      sections: [
        {
          heading: "Do I need any equipment?",
          paragraphs: [
            "Only a phone or laptop with a camera and about 2 metres of clear space. The programs use bodyweight; no dumbbells, bands or mat required.",
          ],
        },
        {
          heading: "Is my camera recorded or uploaded?",
          paragraphs: [
            "No. Frames are processed on your device by MediaPipe Pose; only joint coordinates are used to count reps in the browser. The server receives rep counts, duration and estimated calories when you finish a session.",
          ],
          links: [{ label: "Read the privacy policy", href: "/privacy" }],
        },
        {
          heading: "Why does the AI under-count my reps?",
          paragraphs: [
            "Most cases are missing data, not a weak model: the camera cuts off your feet, loose clothes hide knees and hips, you are backlit, or you stand too close. Place the device 2–3 metres away at chest height, angled 30–45°.",
          ],
          links: [{ label: "See the camera setup guide", href: "/guide" }],
        },
        {
          heading: "Why does a session show 0 calories?",
          paragraphs: [
            "Calories are estimated from duration and movement. A very short session (a few seconds) or one without joint data returns 0. Treat it as a rough reference, not a basis for meal planning.",
          ],
        },
        {
          heading: "How is premium different from free?",
          paragraphs: [
            "Premium unlocks the full schedule and includes AI monitoring. The program price and AI monitoring fee are shown before you pay with PayPal; nothing is added afterwards.",
          ],
        },
        {
          heading: "Can I train offline?",
          paragraphs: [
            "The page needs a connection to load programs, sign you in and save results. Pose detection runs locally, but losing connection mid-session may prevent the result from being saved.",
          ],
        },
        {
          heading: "Where do I change the language?",
          paragraphs: [
            "Use the VI/EN switch at the top right. Your choice is stored in the browser. Program names and descriptions stay in Vietnamese because that is the original training data.",
          ],
        },
        {
          heading: "Where is my data stored?",
          paragraphs: [
            "Your profile and session results live on FitVision servers; sign-in tokens and language live in browser localStorage. The Privacy page lists every category.",
          ],
          links: [{ label: "Open Privacy", href: "/privacy" }],
        },
      ],
    },
  },

  contact: {
    vi: {
      eyebrow: "Hỗ trợ",
      title: "Liên hệ FitVision",
      intro:
        "Chọn kênh phù hợp để được trả lời nhanh nhất. Phần lớn câu hỏi về cách tập đã có sẵn ngay trong ứng dụng.",
      sections: [
        {
          heading: "Trợ lý AI trong ứng dụng",
          paragraphs: [
            "Bấm biểu tượng chat ở góc phải màn hình để hỏi về bài tập, lịch tập, kỹ thuật và dinh dưỡng cơ bản. Trợ lý trả lời ngay, không cần chờ.",
          ],
        },
        {
          heading: "Câu hỏi thường gặp",
          paragraphs: [
            "Các vấn đề về camera, đếm rep, calo, thanh toán và ngôn ngữ đã được tổng hợp ở một trang.",
          ],
          links: [{ label: "Xem câu hỏi thường gặp", href: "/faq" }],
        },
        {
          heading: "Báo lỗi kỹ thuật",
          paragraphs: ["Khi gửi báo lỗi, kèm theo:"],
          bullets: [
            "Thiết bị và trình duyệt (ví dụ: iPhone 13, Safari 17).",
            "Trang đang mở và thao tác ngay trước khi lỗi xuất hiện.",
            "Ảnh chụp màn hình, đặc biệt nếu lỗi liên quan camera hoặc thanh toán.",
          ],
          callout:
            "Càng đủ thông tin, lỗi càng được tái hiện nhanh. Hiện FitVision chưa có hộp thư hỗ trợ công khai; yêu cầu được tiếp nhận qua trợ lý AI và chuyển tới nhóm phát triển.",
        },
        {
          heading: "Về dữ liệu cá nhân",
          paragraphs: [
            "Yêu cầu xem, sửa hoặc xoá dữ liệu được xử lý theo chính sách quyền riêng tư.",
          ],
          links: [{ label: "Đọc chính sách quyền riêng tư", href: "/privacy" }],
        },
      ],
      note: "FitVision không cung cấp tư vấn y tế qua bất kỳ kênh nào. Với chấn thương hoặc bệnh lý, hãy hỏi bác sĩ.",
    },
    en: {
      eyebrow: "Support",
      title: "Contact FitVision",
      intro:
        "Pick the channel that gets you the fastest answer. Most training questions are already answered inside the app.",
      sections: [
        {
          heading: "The in-app AI assistant",
          paragraphs: [
            "Tap the chat icon in the corner to ask about exercises, schedules, technique and basic nutrition. It replies immediately, no waiting.",
          ],
        },
        {
          heading: "Frequently asked questions",
          paragraphs: [
            "Camera, rep counting, calories, payments and language questions are collected on one page.",
          ],
          links: [{ label: "Read the FAQ", href: "/faq" }],
        },
        {
          heading: "Reporting a technical issue",
          paragraphs: ["When you report an issue, include:"],
          bullets: [
            "Device and browser (for example iPhone 13, Safari 17).",
            "The page you were on and what you did right before the error.",
            "A screenshot, especially for camera or payment problems.",
          ],
          callout:
            "More detail means faster reproduction. FitVision does not have a public support inbox yet; requests go through the AI assistant to the development team.",
        },
        {
          heading: "About your personal data",
          paragraphs: [
            "Requests to access, correct or delete data follow the privacy policy.",
          ],
          links: [{ label: "Read the privacy policy", href: "/privacy" }],
        },
      ],
      note: "FitVision does not provide medical advice through any channel. For injuries or medical conditions, ask a doctor.",
    },
  },

  about: {
    vi: {
      eyebrow: "Công ty",
      title: "Về FitVision",
      intro:
        "FitVision biến camera của bạn thành huấn luyện viên: đếm rep, nhắc nghỉ và theo dõi tiến độ mà không cần phòng gym hay thiết bị đeo.",
      sections: [
        {
          heading: "Chúng tôi làm gì",
          paragraphs: [
            "FitVision là ứng dụng tập luyện tại nhà dùng thị giác máy tính. Camera theo dõi 33 điểm trên cơ thể, tính góc khớp và đếm số lần lặp lại theo thời gian thực. Mỗi chương trình kéo dài 28–40 ngày, chia theo tuần với 3–4 buổi mỗi tuần.",
          ],
          links: [{ label: "Xem các chương trình", href: "/workouts" }],
        },
        {
          heading: "AI hoạt động thế nào",
          bullets: [
            "MediaPipe Pose nhận diện 33 điểm khớp ngay trên thiết bị.",
            "Góc gối, hông và khuỷu được so với ngưỡng của từng bài để đếm rep.",
            "Kết quả buổi tập — rep, thời gian, calo ước tính — được lưu vào tài khoản để vẽ biểu đồ tiến độ.",
          ],
        },
        {
          heading: "Nguyên tắc",
          bullets: [
            "Tập được ở nhà, không cần dụng cụ.",
            "Thu thập ít dữ liệu nhất có thể: không lưu video, không bán dữ liệu.",
            "Giá hiển thị rõ trước khi thanh toán, không phí ẩn.",
          ],
        },
        {
          heading: "Giới hạn",
          paragraphs: [
            "AI đếm rep tốt khi thấy rõ toàn thân, nhưng có thể sai khi bị che khuất, ngược sáng hoặc mặc quần áo rộng. FitVision không thay thế bác sĩ, chuyên gia phục hồi chức năng hay huấn luyện viên cá nhân.",
          ],
        },
        {
          heading: "Đội ngũ",
          paragraphs: [
            "FitVision được xây dựng bởi một nhóm nhỏ làm sản phẩm, kỹ thuật và huấn luyện. Chúng tôi tự tập bằng chính ứng dụng này và sửa những chỗ thấy vướng.",
          ],
        },
      ],
    },
    en: {
      eyebrow: "Company",
      title: "About FitVision",
      intro:
        "FitVision turns your camera into a coach: it counts reps, calls rest and tracks progress without a gym or a wearable.",
      sections: [
        {
          heading: "What we do",
          paragraphs: [
            "FitVision is an at-home training app built on computer vision. The camera tracks 33 body landmarks, computes joint angles and counts repetitions in real time. Programs run 28–40 days, split into weeks with 3–4 sessions each.",
          ],
          links: [{ label: "Browse programs", href: "/workouts" }],
        },
        {
          heading: "How the AI works",
          bullets: [
            "MediaPipe Pose detects 33 landmarks directly on your device.",
            "Knee, hip and elbow angles are compared against per-exercise thresholds to count reps.",
            "Session results — reps, duration, estimated calories — are saved to your account for progress charts.",
          ],
        },
        {
          heading: "Principles",
          bullets: [
            "Train at home, with no equipment.",
            "Collect as little data as possible: no video stored, no data sold.",
            "Show the full price before payment, with no hidden fees.",
          ],
        },
        {
          heading: "Limits",
          paragraphs: [
            "The AI counts well when it can see your whole body, but it can be wrong when you are occluded, backlit or wearing loose clothes. FitVision does not replace a doctor, a physiotherapist or a personal trainer.",
          ],
        },
        {
          heading: "The team",
          paragraphs: [
            "FitVision is built by a small team working across product, engineering and coaching. We train with the app ourselves and fix what gets in the way.",
          ],
        },
      ],
    },
  },

  blog: {
    vi: {
      eyebrow: "Blog",
      title: "Ghi chép tập luyện",
      intro:
        "Ba ghi chú ngắn từ việc tự dùng FitVision: cách đặt camera, vì sao số rep sai và những lỗi bodyweight hay gặp.",
      sections: [
        {
          heading: "Vì sao AI đếm thiếu rep khi bạn squat?",
          paragraphs: [
            "Phần lớn trường hợp đếm thiếu không phải do AI yếu mà do khung hình thiếu dữ liệu. Khi bàn chân hoặc hông ra khỏi khung, thuật toán không đủ điểm khớp để xác nhận bạn đã xuống đủ sâu.",
          ],
          bullets: [
            "Camera ngang tầm ngực, cách 2–3 mét.",
            "Quay nghiêng 30–45°, không quay chính diện.",
            "Mặc quần ôm để thấy rõ gối và hông.",
            "Xuống chậm ở nửa dưới động tác; đứng lên quá nhanh dễ mất một rep.",
          ],
        },
        {
          heading: "Đặt điện thoại sao cho AI thấy toàn thân",
          paragraphs: [
            "Một khung hình tốt quyết định phần lớn độ chính xác. Nguyên tắc đơn giản: thấy từ mắt cá chân đến đỉnh đầu, nền không có người đi qua và không ngược sáng.",
          ],
          bullets: [
            "Kê máy lên kệ ngang ngực, không đặt dưới sàn.",
            "Dùng chân máy hoặc tựa vào tường để máy không rung.",
            "Bật đèn trước mặt; tránh cửa sổ nắng ngay sau lưng.",
            "Kiểm tra khung xương trước khi bắt đầu hiệp đầu tiên.",
          ],
        },
        {
          heading: "3 lỗi khi tập bodyweight tại nhà",
          paragraphs: [
            "Tập nửa biên độ: xuống vài centimet rồi lên không xây được sức mạnh và dễ đau gối. Hít thở ngược: nín thở khi gắng sức làm chóng mặt, hãy thở ra khi đẩy lên. Nghỉ quá lâu: 3–5 phút giữa hiệp làm buổi tập mất nhịp; với bodyweight, 60–90 giây là đủ.",
          ],
        },
      ],
      note: "Đây là ghi chép cá nhân, không phải hướng dẫn y khoa.",
    },
    en: {
      eyebrow: "Blog",
      title: "Training notes",
      intro:
        "Three short notes from using FitVision ourselves: camera placement, why rep counts go wrong and common bodyweight mistakes.",
      sections: [
        {
          heading: "Why the AI under-counts your squats",
          paragraphs: [
            "Most under-counts are missing data rather than a weak model. When your feet or hips leave the frame, there are not enough landmarks to confirm you reached depth.",
          ],
          bullets: [
            "Camera at chest height, 2–3 metres away.",
            "Angle it 30–45° to the side, not straight on.",
            "Wear fitted trousers so knees and hips are visible.",
            "Lower slowly through the bottom half; standing up too fast can lose a rep.",
          ],
        },
        {
          heading: "Placing your phone so the AI sees your whole body",
          paragraphs: [
            "A good frame decides most of the accuracy. The simple rule: see from ankles to the top of your head, with no people walking behind and no backlight.",
          ],
          bullets: [
            "Put the device on a shelf at chest height, not on the floor.",
            "Use a tripod or lean it against a wall so it does not shake.",
            "Light your front; avoid a sunny window directly behind you.",
            "Check the skeleton overlay before your first set.",
          ],
        },
        {
          heading: "3 bodyweight mistakes at home",
          paragraphs: [
            "Half-range reps: moving a few centimetres builds no strength and irritates knees. Inverted breathing: holding your breath under load makes you dizzy; exhale as you push up. Resting too long: 3–5 minutes between sets kills the rhythm; for bodyweight, 60–90 seconds is enough.",
          ],
        },
      ],
      note: "These are personal notes, not medical guidance.",
    },
  },

  careers: {
    vi: {
      eyebrow: "Công ty",
      title: "Tuyển dụng",
      intro:
        "FitVision hiện chưa có vị trí nào đang mở. Trang này sẽ được cập nhật khi có.",
      sections: [
        {
          heading: "Chúng tôi sẽ tìm ai",
          bullets: [
            "Kỹ sư thị giác máy tính hoặc ML cho bài toán nhận diện tư thế.",
            "Thiết kế sản phẩm cho luồng tập luyện và dữ liệu tiến độ.",
            "Huấn luyện viên thể hình có kinh nghiệm lập trình chương trình tại nhà.",
          ],
        },
        {
          heading: "Quy trình tuyển dụng",
          bullets: [
            "Gửi hồ sơ kèm sản phẩm bạn từng làm.",
            "Một buổi trao đổi 30 phút về cách bạn giải quyết vấn đề.",
            "Bài tập nhỏ có thù lao, bám sát công việc thật.",
          ],
        },
        {
          heading: "Khi chưa có vị trí phù hợp",
          paragraphs: [
            "Bạn vẫn có thể dùng thử ứng dụng và gửi góp ý qua trang Liên hệ. Chúng tôi đọc hết và ghi lại những góp ý lặp lại.",
          ],
          links: [{ label: "Trang Liên hệ", href: "/contact" }],
        },
      ],
    },
    en: {
      eyebrow: "Company",
      title: "Careers",
      intro:
        "FitVision has no open roles right now. This page will be updated when that changes.",
      sections: [
        {
          heading: "Who we will look for",
          bullets: [
            "Computer vision or ML engineers working on pose recognition.",
            "Product designers for training flows and progress data.",
            "Strength coaches who can program at-home routines.",
          ],
        },
        {
          heading: "Hiring process",
          bullets: [
            "Send your work and something you have shipped.",
            "A 30-minute conversation about how you solve problems.",
            "A small paid exercise close to the real job.",
          ],
        },
        {
          heading: "If nothing fits yet",
          paragraphs: [
            "You can still try the app and send feedback through the Contact page. We read everything and note the feedback that keeps repeating.",
          ],
          links: [{ label: "Contact page", href: "/contact" }],
        },
      ],
    },
  },

  terms: {
    vi: {
      eyebrow: "Pháp lý",
      title: "Điều khoản sử dụng",
      intro:
        "Những điều khoản này áp dụng khi bạn dùng FitVision. Bằng việc tạo tài khoản, bạn đồng ý với chúng.",
      sections: [
        {
          heading: "Phạm vi",
          paragraphs: [
            "FitVision cung cấp chương trình tập luyện, đếm rep bằng camera và theo dõi tiến độ. Ứng dụng chỉ dành cho mục đích tập luyện cá nhân, không phải dịch vụ y tế.",
          ],
        },
        {
          heading: "Tài khoản",
          bullets: [
            "Cung cấp thông tin chính xác và cập nhật khi có thay đổi.",
            "Giữ mật khẩu kín; bạn chịu trách nhiệm cho hoạt động dưới tài khoản của mình.",
            "Không chia sẻ tài khoản cho người khác dùng chung.",
          ],
        },
        {
          heading: "Gói premium và thanh toán",
          paragraphs: [
            "Giá chương trình và phí giám sát AI được hiển thị trước khi bạn xác nhận. Thanh toán được xử lý qua PayPal; FitVision không lưu số thẻ hay thông tin thanh toán của bạn. Khi thanh toán thành công, quyền truy cập chương trình được mở cho tài khoản đã mua.",
          ],
        },
        {
          heading: "Sử dụng hợp lý",
          bullets: [
            "Không dùng ứng dụng để gây hại, phá hoại hoặc truy cập trái phép hệ thống.",
            "Không sao chép, bán lại nội dung chương trình.",
            "Không dùng công cụ tự động để tạo tương tác giả.",
          ],
        },
        {
          heading: "Nội dung và sở hữu trí tuệ",
          paragraphs: [
            "Tên, logo, nội dung chương trình và mã nguồn giao diện thuộc về FitVision hoặc bên cấp phép. Bạn được dùng cho mục đích tập luyện cá nhân, không được phân phối lại.",
          ],
        },
        {
          heading: "Miễn trừ sức khoẻ",
          callout:
            "Tập luyện có rủi ro. Hãy hỏi bác sĩ trước khi bắt đầu nếu bạn có bệnh lý tim mạch, khớp, đang mang thai hoặc vừa phẫu thuật. Dừng ngay khi thấy đau ngực, chóng mặt hoặc khó thở.",
        },
        {
          heading: "Thay đổi điều khoản",
          paragraphs: [
            "Phiên bản mới sẽ được đăng tại trang này. Tiếp tục dùng ứng dụng sau khi điều khoản thay đổi nghĩa là bạn chấp nhận phiên bản mới.",
          ],
        },
      ],
    },
    en: {
      eyebrow: "Legal",
      title: "Terms of use",
      intro:
        "These terms apply when you use FitVision. By creating an account you agree to them.",
      sections: [
        {
          heading: "Scope",
          paragraphs: [
            "FitVision provides training programs, camera-based rep counting and progress tracking. The app is for personal training only and is not a medical service.",
          ],
        },
        {
          heading: "Your account",
          bullets: [
            "Provide accurate information and keep it up to date.",
            "Keep your password private; you are responsible for activity under your account.",
            "Do not share one account between several people.",
          ],
        },
        {
          heading: "Premium plans and payment",
          paragraphs: [
            "Program prices and the AI monitoring fee are shown before you confirm. Payment is processed by PayPal; FitVision does not store card numbers or payment details. After a successful payment, access is unlocked for the purchasing account.",
          ],
        },
        {
          heading: "Fair use",
          bullets: [
            "Do not use the app to cause harm, damage or gain unauthorised access.",
            "Do not copy or resell program content.",
            "Do not use automated tools to generate fake activity.",
          ],
        },
        {
          heading: "Content and intellectual property",
          paragraphs: [
            "The name, logo, program content and interface code belong to FitVision or its licensors. You may use them for personal training, not redistribute them.",
          ],
        },
        {
          heading: "Health disclaimer",
          callout:
            "Training carries risk. Ask a doctor before starting if you have a heart or joint condition, are pregnant or recently had surgery. Stop immediately if you feel chest pain, dizziness or shortness of breath.",
        },
        {
          heading: "Changes to these terms",
          paragraphs: [
            "New versions will be published on this page. Continuing to use the app after a change means you accept the new version.",
          ],
        },
      ],
    },
  },

  privacy: {
    vi: {
      eyebrow: "Pháp lý",
      title: "Quyền riêng tư",
      intro:
        "FitVision thu thập ít dữ liệu nhất có thể để chạy ứng dụng. Trang này nói rõ dữ liệu nào được lưu, ở đâu và bạn kiểm soát thế nào.",
      sections: [
        {
          heading: "Dữ liệu chúng tôi lưu",
          bullets: [
            "Thông tin tài khoản: họ tên, email, mật khẩu đã băm.",
            "Hồ sơ tập luyện: mục tiêu, chiều cao, cân nặng, ngày sinh nếu bạn nhập.",
            "Kết quả buổi tập: số rep, thời gian, calo ước tính, ngày tập.",
            "Chương trình đã tham gia và trạng thái thanh toán.",
            "Đặc trưng khuôn mặt đã mã hoá, phiên bản đồng ý và nhật ký xác thực nếu bạn đăng ký xác thực khuôn mặt.",
          ],
        },
        {
          heading: "Camera",
          paragraphs: [
            "Khung hình camera được xử lý ngay trên thiết bị bằng MediaPipe Pose. Video không được ghi lại và không được gửi lên máy chủ FitVision. Chỉ các con số như số rep, thời gian và calo ước tính được lưu khi bạn kết thúc buổi.",
          ],
        },
        {
          heading: "Dữ liệu khuôn mặt",
          paragraphs: [
            "Để chống chia sẻ tài khoản AI Coach, mỗi phiên AI yêu cầu xác thực khuôn mặt của chủ tài khoản. Khuôn mặt được nhận diện hoàn toàn trên trình duyệt bằng mô hình face-api tự lưu trữ; ảnh và video không được tải lên máy chủ.",
            "Khi bạn đồng ý đăng ký, máy chủ chỉ lưu vector đặc trưng 128 chiều đã mã hoá AES-256-GCM, phiên bản đồng ý, thời điểm xác thực gần nhất và nhật ký các lần xác thực (thành công, thất bại, khoá tạm thời) để chống lạm dụng.",
            "Bạn có thể đổi hoặc xoá dữ liệu khuôn mặt bất cứ lúc nào trong Hồ sơ → Bảo mật; thao tác này yêu cầu nhập mật khẩu hiện tại. Sai quá 5 lần liên tiếp sẽ tạm khoá xác thực 10 phút. Mỗi tài khoản chỉ chạy được một phiên AI tại một thời điểm; mở phiên trên thiết bị khác sẽ tạm dừng thiết bị cũ.",
            "Giới hạn: kiểm tra cử động (chớp mắt, quay đầu) được thực hiện ở phía trình duyệt nên không chống được kẻ tấn công sửa đổi client hoặc phát lại video tinh vi. Cơ chế này nhằm ngăn chia sẻ tài khoản thông thường, không phải hệ thống sinh trắc học chống giả mạo cấp cao.",
          ],
        },
        {
          heading: "Lưu trên thiết bị",
          bullets: [
            "Token đăng nhập (access và refresh) trong localStorage để giữ phiên.",
            "Ngôn ngữ đã chọn (VI/EN) trong localStorage.",
            "Mã thiết bị ẩn danh trong localStorage để gắn phiên xác thực với đúng thiết bị.",
            "Ứng dụng dùng Vercel Analytics để đếm lượt truy cập, không dùng để nhận diện cá nhân.",
          ],
        },
        {
          heading: "Chia sẻ dữ liệu",
          paragraphs: [
            "FitVision không bán dữ liệu cá nhân. Dữ liệu chỉ được chia sẻ với nhà cung cấp hạ tầng và thanh toán (PayPal) ở mức cần thiết để vận hành, hoặc khi pháp luật yêu cầu.",
          ],
        },
        {
          heading: "Quyền của bạn",
          bullets: [
            "Xem và sửa hồ sơ trong mục Tài khoản.",
            "Đổi hoặc xoá dữ liệu khuôn mặt trong Hồ sơ → Bảo mật.",
            "Yêu cầu xoá tài khoản và dữ liệu tập luyện.",
            "Rút lại quyền camera bất cứ lúc nào trong cài đặt trình duyệt.",
          ],
          links: [{ label: "Gửi yêu cầu qua trang Liên hệ", href: "/contact" }],
        },
        {
          heading: "Bảo mật và lưu trữ",
          paragraphs: [
            "Mật khẩu được băm trước khi lưu. Kết nối dùng HTTPS khi ứng dụng chạy trên tên miền thật. Kết quả tập luyện được giữ chừng nào tài khoản còn hoạt động, hoặc đến khi bạn yêu cầu xoá.",
          ],
        },
        {
          heading: "Trẻ vị thành niên",
          paragraphs: [
            "FitVision dành cho người từ 16 tuổi. Người dưới 16 cần sự đồng ý và giám sát của phụ huynh hoặc người giám hộ.",
          ],
        },
      ],
      note: "Câu hỏi về dữ liệu: xem trang Liên hệ.",
    },
    en: {
      eyebrow: "Legal",
      title: "Privacy",
      intro:
        "FitVision collects as little data as it needs to run. This page explains what is stored, where, and how you stay in control.",
      sections: [
        {
          heading: "Data we store",
          bullets: [
            "Account information: name, email, hashed password.",
            "Training profile: goal, height, weight and date of birth if you enter them.",
            "Session results: reps, duration, estimated calories, training date.",
            "Programs you joined and payment status.",
            "Encrypted face descriptor, consent version and verification logs if you enroll face verification.",
          ],
        },
        {
          heading: "Camera",
          paragraphs: [
            "Camera frames are processed on your device by MediaPipe Pose. Video is not recorded and is not sent to FitVision servers. Only numbers such as rep count, duration and estimated calories are saved when a session ends.",
          ],
        },
        {
          heading: "Face data",
          paragraphs: [
            "To prevent AI Coach account sharing, each AI session requires the account owner's face. Face recognition runs entirely in your browser using self-hosted face-api models; photos and video are never uploaded to the server.",
            "When you consent to enrollment, the server only stores a 128-dimensional face descriptor encrypted with AES-256-GCM, the consent version, the last verification time and verification logs (success, failure, temporary lockout) for abuse prevention.",
            "You can change or delete face data at any time in Profile → Security; this requires your current password. Five consecutive failures trigger a 10-minute lockout. Each account can run only one AI session at a time; starting on another device pauses the previous one.",
            "Limitation: liveness checks (blink, head turn) run in the browser and cannot stop a modified client or sophisticated video replay. This mechanism deters casual account sharing; it is not a high-assurance anti-spoofing biometric system.",
          ],
        },
        {
          heading: "Stored on your device",
          bullets: [
            "Sign-in tokens (access and refresh) in localStorage to keep you signed in.",
            "Your chosen language (VI/EN) in localStorage.",
            "An anonymous device ID in localStorage to bind verification to this device.",
            "The app uses Vercel Analytics to count visits, not to identify individuals.",
          ],
        },
        {
          heading: "Sharing",
          paragraphs: [
            "FitVision does not sell personal data. Data is shared with infrastructure and payment providers (PayPal) only as needed to operate, or when required by law.",
          ],
        },
        {
          heading: "Your rights",
          bullets: [
            "View and edit your profile in Account.",
            "Change or delete face data in Profile → Security.",
            "Request deletion of your account and training data.",
            "Revoke camera permission at any time in your browser settings.",
          ],
          links: [{ label: "Send a request via Contact", href: "/contact" }],
        },
        {
          heading: "Security and retention",
          paragraphs: [
            "Passwords are hashed before storage. Connections use HTTPS when the app runs on a real domain. Training results are kept while your account is active, or until you request deletion.",
          ],
        },
        {
          heading: "Minors",
          paragraphs: [
            "FitVision is for people aged 16 and over. Anyone younger needs consent and supervision from a parent or guardian.",
          ],
        },
      ],
      note: "Data questions: see the Contact page.",
    },
  },
};
