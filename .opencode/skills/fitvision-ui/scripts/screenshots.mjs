#!/usr/bin/env node
/**
 * FitVision screenshot audit — chụp trang admin + trang khách hàng ở 3 breakpoint.
 *
 *   node .opencode/skills/fitvision-ui/scripts/screenshots.mjs                 # admin (mặc định)
 *   node .opencode/skills/fitvision-ui/scripts/screenshots.mjs --set app       # trang khách hàng
 *   node .opencode/skills/fitvision-ui/scripts/screenshots.mjs --set app --widths 390,1440
 *   node .opencode/skills/fitvision-ui/scripts/screenshots.mjs --only billing --dialog
 *
 * Yêu cầu: web đang chạy (mặc định http://localhost:3000), API sống.
 * Dùng puppeteer-core + jsonwebtoken có sẵn trong repo. Không cài thêm gì.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import puppeteer from "puppeteer-core";
import jwt from "jsonwebtoken";

const argv = process.argv.slice(2);
const getArg = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = argv[index + 1];
  return value && !value.startsWith("--") ? value : true;
};

const BASE = getArg("base", process.env.QA_BASE_URL || "http://localhost:3000");
const API = getArg("api", process.env.QA_API_URL || "http://localhost:8000");
const OUT = resolve(
  getArg(
    "out",
    process.env.QA_OUT_DIR ||
      "C:/Users/TAN NHAT/AppData/Local/Temp/opencode/fitvision-qa/audit",
  ),
);
const SET = String(getArg("set", "admin"));
const LOCALE = getArg("locale", "vi");
const WIDTHS = String(getArg("widths", "390,768,1440"))
  .split(",")
  .map((w) => Number(w.trim()))
  .filter(Boolean);
const ONLY = getArg("only", null);
const DIALOG = argv.includes("--dialog");
const CHROME =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const JWT_SECRET = process.env.QA_JWT_SECRET || "abcdefgh";
const USER_ID =
  process.env.QA_USER_ID || "cb5d1d8b-396b-47dd-b6f5-c5e4e7f6061c";
const USER_EMAIL = process.env.QA_USER_EMAIL || "nhat123@gmail.com";

const ADMIN_ROUTES = [
  { slug: "dashboard", path: "/admin", expect: "" },
  { slug: "users", path: "/admin/users", expect: "Người dùng" },
  { slug: "enrollments", path: "/admin/enrollments", expect: "Đăng ký tập" },
  { slug: "billing", path: "/admin/billing", expect: "Thanh toán" },
  { slug: "analytics", path: "/admin/analytics", expect: "Thống kê" },
  { slug: "pricing", path: "/admin/pricing", expect: "Quản lý bảng giá" },
  { slug: "programs", path: "/admin/programs", expect: "Chương trình" },
  { slug: "homepage", path: "/admin/homepage", expect: "Trang chủ" },
  { slug: "exercises", path: "/admin/exercises", expect: "Bài tập" },
];

// Trang khách hàng: guest = chưa đăng nhập, user = có token.
const APP_ROUTES = [
  { slug: "home", path: "/", expect: "FitVision", auth: false },
  { slug: "login", path: "/login", expect: "Đăng nhập", auth: false },
  { slug: "signup", path: "/signup", expect: "Đăng ký", auth: false },
  { slug: "workouts", path: "/workouts", expect: "Chương trình", auth: false },
  { slug: "workout-detail", path: null, expect: "Chương trình", auth: false },
  { slug: "workout-detail-member", path: null, expect: "Chương trình", auth: true },
  {
    slug: "session",
    path: "/session?workout=beginner-full-body-30&mode=no-camera",
    expect: "Buổi tập",
    auth: true,
  },
  { slug: "progress", path: "/progress", expect: "Tiến độ", auth: true },
  { slug: "my-programs", path: "/my-programs", expect: "Chương trình", auth: true },
  { slug: "profile", path: "/profile", expect: "Hồ sơ", auth: true },
  {
    slug: "create-profile",
    path: "/create-profile",
    expect: "Hồ sơ",
    auth: true,
  },
  // Trang nội dung tĩnh (footer). `expect` dùng "FitVision" vì chạy được cả
  // locale vi và en, tránh timeout 30s khi chụp bản tiếng Anh.
  { slug: "guide", path: "/guide", expect: "FitVision", auth: false },
  { slug: "faq", path: "/faq", expect: "FitVision", auth: false },
  { slug: "contact", path: "/contact", expect: "FitVision", auth: false },
  { slug: "about", path: "/about", expect: "FitVision", auth: false },
  { slug: "blog", path: "/blog", expect: "FitVision", auth: false },
  { slug: "careers", path: "/careers", expect: "FitVision", auth: false },
  { slug: "terms", path: "/terms", expect: "FitVision", auth: false },
  { slug: "privacy", path: "/privacy", expect: "FitVision", auth: false },
  // Trang 404: giữ đúng nhận diện và không tràn ngang ở mọi khổ.
  { slug: "not-found", path: "/khong-ton-tai", expect: "không tồn tại", auth: false },
];

const token = jwt.sign(
  {
    id: USER_ID,
    username: USER_EMAIL,
    role: "admin",
    type: "access",
  },
  JWT_SECRET,
  { expiresIn: "1d" },
);

const user = {
  id: USER_ID,
  email: USER_EMAIL,
  name: "Phan Tan Nhat",
  fullName: "Phan Tan Nhat",
  role: "admin",
  isAdmin: true,
  height: 175,
  weight: 70,
  fitnessLevel: "intermediate",
  fitnessGoal: "muscle-gain",
  createdAt: "2026-03-04T09:08:52.366Z",
};

/** Lấy id chương trình thật từ API để mở trang chi tiết. */
async function resolveWorkoutId() {
  try {
    const res = await fetch(`${API}/api/programs`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const payload = await res.json();
    const list = payload?.data ?? payload;
    const first = Array.isArray(list) ? list[0] : null;
    return first?.id ?? null;
  } catch {
    return null;
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

let ROUTES = SET === "app" ? APP_ROUTES : ADMIN_ROUTES;
if (SET === "app") {
  const workoutId = await resolveWorkoutId();
  ROUTES = ROUTES.map((route) =>
    route.slug.startsWith("workout-detail")
      ? { ...route, path: workoutId ? `/workouts/${workoutId}` : "/workouts" }
      : route,
  );
}

const selected = ONLY ? ROUTES.filter((r) => r.slug === String(ONLY)) : ROUTES;
if (!selected.length) {
  console.error(`Không có route nào khớp --only=${ONLY} (set=${SET})`);
  process.exit(1);
}

async function openPage(browser, width, withAuth) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    // 404 tài nguyên tĩnh (favicon, Vercel insights) đã được bắt ở response.
    if (/Failed to load resource.*404/.test(text)) return;
    errors.push(`console: ${text}`);
  });
  page.on("response", (res) => {
    const url = res.url();
    // Bỏ qua script analytics của Vercel: không tồn tại khi chạy `next start` local.
    if (url.includes("/_vercel/insights/")) return;
    if (url.includes("/api/") && res.status() >= 400) {
      errors.push(`http ${res.status()} ${url}`);
    }
  });
  await page.evaluateOnNewDocument(
    (data) => {
      try {
        localStorage.clear();
        localStorage.setItem("fitvision_locale", data.locale);
        if (!data.auth) return;
        localStorage.setItem("fitvision_access_token", data.token);
        localStorage.setItem("fitvision_refresh_token", "qa-refresh-token");
        localStorage.setItem("fitvision_user_data", JSON.stringify(data.user));
      } catch {
        /* about:blank */
      }
    },
    { auth: withAuth, token, user, locale: LOCALE },
  );
  return { page, errors };
}

const browser = await puppeteer.launch({
  headless: "new",
  executablePath: CHROME,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  defaultViewport: null,
});

const report = [];

try {
  for (const route of selected) {
    for (const width of WIDTHS) {
      const withAuth = SET === "app" ? Boolean(route.auth) : true;
      const { page, errors } = await openPage(browser, width, withAuth);
      const entry = {
        set: SET,
        route: route.path,
        slug: route.slug,
        width,
        auth: withAuth,
        ok: false,
        h1: "",
        rows: 0,
        overflowX: false,
        scrollWidth: 0,
        clientWidth: 0,
        errors,
        shots: [],
      };

      try {
        await page.goto(`${BASE}${route.path}`, {
          waitUntil: "domcontentloaded",
          timeout: 120000,
        });
        await page
          .waitForFunction(
            () => {
              const h1 = document.querySelector("h1");
              return h1 && h1.textContent.trim().length > 0;
            },
            { timeout: 120000 },
          )
          .catch(() => {});
        if (typeof page.waitForNetworkIdle === "function") {
          await page
            .waitForNetworkIdle({ idleTime: 700, timeout: 15000 })
            .catch(() => {});
        }
        if (route.expect) {
          await page
            .waitForFunction(
              (text) => document.body.innerText.includes(text),
              { timeout: 30000 },
              route.expect,
            )
            .catch(() => {});
        }
        await wait(1800);

        if (SET === "admin") {
          // Admin shell dùng layout h-screen + vùng scroll riêng, nên fullPage
          // không tự bắt được nội dung dưới màn hình. Nới viewport theo chiều
          // cao thật của <main> rồi mới chụp.
          const contentHeight = await page.evaluate(() => {
            const main = document.querySelector("main");
            const docHeight = Math.max(
              document.documentElement.scrollHeight,
              document.body.scrollHeight,
            );
            return Math.max(main ? main.scrollHeight + 80 : 0, docHeight);
          });
          if (contentHeight > 1000) {
            const target = Math.min(contentHeight + 200, 6000);
            await page.setViewport({
              width,
              height: target,
              deviceScaleFactor: 1,
            });
            await wait(600);
          } else {
            await page.setViewport({
              width,
              height: 1100,
              deviceScaleFactor: 1,
            });
            await wait(400);
          }
        } else {
          // Trang khách hàng scroll ở document: nới viewport để ảnh không bị
          // cắt bởi chiều cao 1000 mặc định.
          const docHeight = await page.evaluate(() =>
            Math.max(
              document.documentElement.scrollHeight,
              document.body.scrollHeight,
            ),
          );
          if (docHeight > 1000) {
            await page.setViewport({
              width,
              height: Math.min(docHeight + 120, 8000),
              deviceScaleFactor: 1,
            });
            await wait(600);
          }
        }

        const metrics = await page.evaluate(() => ({
          h1: document.querySelector("h1")?.textContent?.trim() || "",
          rows: document.querySelectorAll("tbody tr").length,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        entry.h1 = metrics.h1;
        entry.rows = metrics.rows;
        entry.scrollWidth = metrics.scrollWidth;
        entry.clientWidth = metrics.clientWidth;
        entry.overflowX = metrics.scrollWidth > metrics.clientWidth + 1;
        entry.ok = true;

        const baseShot = join(OUT, `${route.slug}-${width}.png`);
        await page.screenshot({ path: baseShot, fullPage: true });
        entry.shots.push(baseShot);

        if (DIALOG && SET === "admin") {
          const clicked = await page
            .evaluate(() => {
              const row = document.querySelector("tbody tr");
              if (!row) return false;
              row.dispatchEvent(
                new MouseEvent("click", { bubbles: true, cancelable: true }),
              );
              return true;
            })
            .catch(() => false);
          if (clicked) {
            await wait(900);
            const dialogShot = join(OUT, `${route.slug}-${width}-dialog.png`);
            await page.screenshot({ path: dialogShot, fullPage: false });
            entry.shots.push(dialogShot);
            entry.dialog = await page.evaluate(
              () => document.querySelectorAll('[role="dialog"]').length > 0,
            );
          }
        }
      } catch (error) {
        entry.error = error.message;
      } finally {
        report.push(entry);
        const state = entry.error
          ? `ERROR ${entry.error}`
          : `rows=${entry.rows} overflow=${entry.overflowX ? "YES" : "no"} errors=${entry.errors.length}`;
        console.log(`${entry.ok ? "ok  " : "fail"} ${route.slug}-${width}  ${state}`);
        await page.close().catch(() => {});
      }
    }
  }
} finally {
  await browser.close().catch(() => {});
}

const reportPath = join(OUT, `report-${SET}.json`);
writeFileSync(reportPath, JSON.stringify(report, null, 2));

const overflow = report.filter((r) => r.overflowX);
const withErrors = report.filter((r) => r.errors.length);
const failed = report.filter((r) => !r.ok);

console.log("");
console.log(`set: ${SET}`);
console.log(`out: ${OUT}`);
console.log(`shots: ${report.reduce((n, r) => n + r.shots.length, 0)}`);
console.log(`overflow-x: ${overflow.length}${overflow.length ? ` (${overflow.map((r) => `${r.slug}-${r.width}`).join(", ")})` : ""}`);
console.log(`console/api errors: ${withErrors.length}`);
console.log(`failed pages: ${failed.length}`);
console.log(`report: ${reportPath}`);

process.exit(failed.length ? 1 : 0);
