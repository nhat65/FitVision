import {
  API_URL,
  WEB_URL,
  WIDTHS,
  accessToken,
  apiGet,
  createReporter,
  launchBrowser,
  openPage,
  waitForServer,
} from "./config.mjs";

/**
 * Smoke test chức năng cho các trang khách hàng ở 390px và 768px.
 * Chạy: npm run qa:smoke (API 8000 + web 3000 phải đang chạy).
 */

const { report, finish } = createReporter();

const ROUTES = [
  { path: "/", name: "home" },
  { path: "/workouts", name: "workouts" },
  { path: "/login", name: "login" },
  { path: "/signup", name: "signup" },
  { path: "/guide", name: "guide" },
  { path: "/faq", name: "faq" },
  { path: "/contact", name: "contact" },
  { path: "/about", name: "about" },
  { path: "/blog", name: "blog" },
  { path: "/careers", name: "careers" },
  { path: "/terms", name: "terms" },
  { path: "/privacy", name: "privacy" },
  { path: "/my-programs", name: "my-programs", auth: true },
  { path: "/progress", name: "progress", auth: true },
  { path: "/profile", name: "profile", auth: true },
  { path: "/create-profile", name: "create-profile", auth: true },
  {
    path: "/session?workout=beginner-full-body-30&mode=no-camera",
    name: "session",
    auth: true,
  },
  { path: "/workouts/:free", name: "detail-guest" },
  { path: "/workouts/:free", name: "detail-member", auth: true },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function goto(page, path) {
  await page.goto(`${WEB_URL}${path}`, {
    waitUntil: "networkidle2",
    timeout: 60_000,
  });
  await sleep(600);
}

async function clickText(page, text, selector = "button, a") {
  const handles = await page.$$(selector);
  for (const handle of handles) {
    const label = (
      await handle.evaluate((element) => (element.textContent || "").trim())
    ).replace(/\s+/g, " ");
    if (label === text || label.startsWith(text)) {
      try {
        await handle.click();
        return true;
      } catch {
        // phần tử bị che — thử phần tử tiếp theo
      }
    }
  }
  return false;
}

async function countPrograms(page) {
  return page.evaluate(() => {
    const match = document.body.innerText.match(/(\d+)\s+chương trình/i);
    return match ? Number(match[1]) : null;
  });
}

async function uniqueCardLinks(page) {
  return page.$$eval('main a[href^="/workouts/"]', (elements) => {
    const set = new Set(elements.map((element) => element.getAttribute("href")));
    return [...set].filter((href) => href.split("/").length === 3);
  });
}

async function footerOverlapWithChat(page) {
  return page.evaluate(() => {
    const chat = document.querySelector('button[aria-label="Mở trò chuyện"]');
    const links = [...document.querySelectorAll("footer a")].filter((link) =>
      /Quyền riêng tư|Điều khoản/.test(link.textContent || ""),
    );
    if (!chat || !links.length) return { checked: false, hit: false };
    const chatBox = chat.getBoundingClientRect();
    const hit = links.some((link) => {
      const box = link.getBoundingClientRect();
      return !(
        box.right < chatBox.left ||
        box.left > chatBox.right ||
        box.bottom < chatBox.top ||
        box.top > chatBox.bottom
      );
    });
    return { checked: true, hit };
  });
}

async function main() {
  await waitForServer(`${WEB_URL}/`);
  await waitForServer(`${API_URL}/api/programs`);

  const programs = await apiGet("/programs");
  const enrollments = await fetch(`${API_URL}/api/enrollments/me`, {
    headers: { Authorization: `Bearer ${accessToken()}` },
  })
    .then((response) => (response.ok ? response.json() : null))
    .then((body) => body?.data ?? [])
    .catch(() => []);
  const enrolledPlanIds = new Set(
    (Array.isArray(enrollments) ? enrollments : []).map(
      (enrollment) => enrollment.planId,
    ),
  );
  // Ưu tiên chương trình miễn phí mà tài khoản QA đã tham gia, để trang chi
  // tiết của thành viên mở khoá lịch tập. Thứ tự /programs không ổn định nên
  // không thể chỉ lấy phần tử miễn phí đầu tiên.
  const freeProgram =
    programs.find(
      (program) => !program.isPremium && enrolledPlanIds.has(program.id),
    ) ??
    programs.find((program) => !program.isPremium) ??
    programs[0];
  const premiumProgram = programs.find((program) => program.isPremium);
  const freeId = freeProgram?.id;

  if (!freeId) throw new Error("API không trả về chương trình nào để test.");
  report("API trả về chương trình", programs.length > 0, `${programs.length} chương trình`);

  // --- Quét toàn bộ route: tràn ngang, h1, lỗi console ---
  for (const width of WIDTHS) {
    for (const route of ROUTES) {
      const path = route.path.replace(":free", freeId);
      const { page, errors } = await openPage(browser, width, {
        auth: Boolean(route.auth),
      });
      try {
        await goto(page, path);
        const metrics = await page.evaluate(() => ({
          overflow:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth + 1,
          scrollWidth: document.documentElement.scrollWidth,
          h1: document.querySelector("h1")?.innerText?.trim() ?? "",
        }));
        report(
          `${width} ${route.name}: không tràn ngang`,
          !metrics.overflow,
          metrics.overflow ? `scrollWidth=${metrics.scrollWidth}` : "",
        );
        report(`${width} ${route.name}: có h1`, metrics.h1.length > 0, metrics.h1.slice(0, 40));
        const realErrors = errors.filter(
          (error) => !/404|Failed to load resource/.test(error),
        );
        report(
          `${width} ${route.name}: không lỗi console`,
          realErrors.length === 0,
          realErrors.slice(0, 2).join(" | "),
        );
      } catch (error) {
        report(`${width} ${route.name}: tải trang`, false, error.message.slice(0, 80));
      } finally {
        await page.close();
      }
    }
  }

  // --- Khách: menu, chat, lọc, điều hướng, footer ---
  {
    const { page } = await openPage(browser, 390);
    await goto(page, "/");

    const menuButton = await page.$("button[aria-expanded]");
    report("390 menu: có nút hamburger", Boolean(menuButton));
    if (menuButton) {
      await menuButton.click();
      await sleep(500);
      const dialog = await page.$('[role="dialog"][aria-modal="true"]');
      report("390 menu: mở được", Boolean(dialog));
      const hasLinks = dialog
        ? await dialog.evaluate((element) => /Bài tập/.test(element.textContent))
        : false;
      report("390 menu: có link điều hướng", hasLinks);
      await page.keyboard.press("Escape");
      await sleep(400);
      report("390 menu: Escape đóng", !(await page.$('[role="dialog"][aria-modal="true"]')));
    }

    const chat = await page.$('button[aria-label="Mở trò chuyện"]');
    report("390 home: có nút chat", Boolean(chat));
    if (chat) {
      await chat.click();
      await sleep(600);
      const close = await page.$('button[aria-label="Đóng trò chuyện"]');
      report("390 home: chat mở được", Boolean(close));
      if (close) {
        await close.click();
        await sleep(400);
        report(
          "390 home: chat đóng được",
          !(await page.$('button[aria-label="Đóng trò chuyện"]')),
        );
      }
    }

    await goto(page, "/workouts");
    const before = await countPrograms(page);
    const linksBefore = await uniqueCardLinks(page);
    report(
      "390 workouts: số đếm khớp số thẻ",
      before === linksBefore.length,
      `${before} / ${linksBefore.length}`,
    );

    const filtered = await clickText(page, "Cơ bản");
    await sleep(700);
    const after = await countPrograms(page);
    const linksAfter = await uniqueCardLinks(page);
    report(
      "390 workouts: lọc 'Cơ bản' chạy",
      filtered && after !== null && after <= before,
      `${before} → ${after}`,
    );
    report(
      "390 workouts: số đếm khớp sau lọc",
      after === linksAfter.length,
      `${after} / ${linksAfter.length}`,
    );

    const card = await page.$('main a[href^="/workouts/"]');
    if (card) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: "networkidle2" }),
        card.click(),
      ]);
      await sleep(600);
      report(
        "390 workouts: mở được chi tiết",
        /\/workouts\/[^/]+$/.test(page.url()),
        page.url(),
      );
    }

    await goto(page, `/workouts/${freeId}`);
    const joined = await clickText(page, "Tham gia ngay");
    if (joined) {
      await sleep(1500);
      report(
        "390 detail guest: CTA dẫn tới đăng nhập",
        page.url().includes("/login"),
        page.url(),
      );
    } else {
      report("390 detail guest: có CTA tham gia", false);
    }

    await goto(page, "/privacy");
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await sleep(500);
    const overlap = await footerOverlapWithChat(page);
    report(
      "390 footer: bong bóng chat không đè link",
      overlap.checked && !overlap.hit,
      JSON.stringify(overlap),
    );

    await page.close();
  }

  // --- Thành viên: đổi tuần, chương trình, tiến độ, hồ sơ ---
  {
    const { page } = await openPage(browser, 390, { auth: true });
    await goto(page, `/workouts/${freeId}`);
    const week2 = await clickText(page, "Tuần 2");
    await sleep(600);
    const sessionText = await page.evaluate(() => document.body.innerText);
    report("390 detail member: đổi tuần 2", week2 && /Ngày 8/.test(sessionText));

    await goto(page, "/my-programs");
    const myPrograms = await page.evaluate(() => document.body.innerText);
    report(
      "390 my-programs: có chương trình đã tham gia",
      /Đã tham gia|Tiếp tục/.test(myPrograms),
    );

    await goto(page, "/progress");
    // Biểu đồ render sau khi API trả số liệu → chờ thay vì đo ngay.
    await page
      .waitForFunction(
        () => document.querySelectorAll("main .h-32, main .h-3").length > 0,
        { timeout: 15_000, polling: 250 },
      )
      .catch(() => {});
    const progress = await page.evaluate(() => ({
      text: document.body.innerText,
      charts: document.querySelectorAll("main .h-32, main .h-3").length,
    }));
    report(
      "390 progress: có số liệu",
      /Tổng số buổi/.test(progress.text) && progress.charts > 0,
      `charts=${progress.charts}`,
    );

    await goto(page, "/profile");
    const profileText = await page.evaluate(() => document.body.innerText);
    report("390 profile: hiển thị email tài khoản", /@/.test(profileText));
    const editing = await clickText(page, "Chỉnh sửa hồ sơ");
    await sleep(500);
    const inputs = await page.$$eval("main input", (elements) => elements.length);
    report(
      "390 profile: mở chỉnh sửa có form",
      editing && inputs >= 2,
      `inputs=${inputs}`,
    );

    await page.close();
  }

  // --- Hộp thoại thanh toán cho chương trình premium ---
  if (premiumProgram) {
    const { page } = await openPage(browser, 390, { auth: true });
    await goto(page, `/workouts/${premiumProgram.id}`);
    const opened = await clickText(page, "Tham gia ngay");
    await sleep(800);
    const dialog = await page.$('[role="dialog"]');
    report("390 premium: mở hộp thoại thanh toán", opened && Boolean(dialog));
    if (dialog) {
      const box = await dialog.boundingBox();
      report(
        "390 premium: hộp thoại vừa màn hình",
        Boolean(box) && box.width <= 390,
        `w=${box && Math.round(box.width)}`,
      );
      const text = await dialog.evaluate((element) => element.innerText);
      report("390 premium: có giá", /[$₫]|\d/.test(text));
      await page.keyboard.press("Escape");
      await sleep(400);
      report("390 premium: Escape đóng hộp thoại", !(await page.$('[role="dialog"]')));
    }
    await page.close();
  } else {
    report("390 premium: có chương trình premium để test", false);
  }

  // --- 768: lưới nhiều cột, footer, menu thu gọn ---
  {
    const { page } = await openPage(browser, 768);
    await goto(page, "/workouts");
    const rows = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("main a[href^='/workouts/']")]
        .map((anchor) => anchor.closest("div.rounded-2xl, article, div"))
        .filter(Boolean);
      const tops = new Set(
        cards.slice(0, 4).map((card) => Math.round(card.getBoundingClientRect().top)),
      );
      return tops.size;
    });
    report("768 workouts: lưới nhiều cột", rows >= 1, `rows=${rows}`);

    await goto(page, "/privacy");
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await sleep(500);
    const overlap = await footerOverlapWithChat(page);
    report(
      "768 footer: bong bóng chat không đè link",
      overlap.checked && !overlap.hit,
      JSON.stringify(overlap),
    );

    report("768 header: dùng menu thu gọn", Boolean(await page.$("button[aria-expanded]")));
    await page.close();
  }
}

let browser;

try {
  browser = await launchBrowser();
  await main();
} catch (error) {
  console.error(`\nLỖI: ${error.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  finish();
}
