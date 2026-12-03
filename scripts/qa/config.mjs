import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import jwt from "jsonwebtoken";
import puppeteer from "puppeteer-core";

/**
 * Cấu hình chung cho bộ QA chạy trên máy local.
 * Mọi thứ có thể override bằng biến môi trường để không phụ thuộc máy dev.
 */

const CHROME_CANDIDATES = {
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ],
  darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
  linux: [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ],
};

function resolveChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const found = (CHROME_CANDIDATES[process.platform] ?? []).find((p) =>
    existsSync(p),
  );
  if (!found) {
    throw new Error(
      "Không tìm thấy Chrome. Đặt biến CHROME_PATH trỏ tới chrome.exe rồi chạy lại.",
    );
  }
  return found;
}

export const CHROME_PATH = resolveChrome();
export const WEB_URL = (process.env.QA_WEB_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);
export const API_URL = (process.env.QA_API_URL || "http://localhost:8000").replace(
  /\/+$/,
  "",
);
export const WIDTHS = [390, 768];
export const OUT_DIR = path.resolve(process.cwd(), process.env.QA_OUT_DIR || ".qa-out");

/** Secret JWT của API local; chỉ dùng để ký token QA, không phải secret production. */
const JWT_SECRET = process.env.QA_JWT_SECRET || "abcdefgh";

export const QA_USER = {
  id: process.env.QA_USER_ID || "cb5d1d8b-396b-47dd-b6f5-c5e4e7f6061c",
  email: process.env.QA_USER_EMAIL || "nhat123@gmail.com",
  name: process.env.QA_USER_NAME || "Phan Tan Nhat",
  role: "admin",
  isAdmin: true,
  height: 175,
  weight: 70,
  fitnessLevel: "intermediate",
  fitnessGoal: "muscle-gain",
  createdAt: "2026-03-04T09:08:52.366Z",
};

export function accessToken() {
  return jwt.sign(
    {
      id: QA_USER.id,
      username: QA_USER.email,
      role: QA_USER.role,
      type: "access",
    },
    JWT_SECRET,
    { expiresIn: "1h" },
  );
}

export async function apiGet(pathname) {
  const response = await fetch(`${API_URL}/api${pathname}`);
  if (!response.ok) {
    throw new Error(`GET ${pathname} → ${response.status}`);
  }
  const body = await response.json();
  return body?.data ?? body;
}

/** Origin LAN (http) để kiểm tra nhánh "camera cần HTTPS" như trên điện thoại. */
export function lanOrigin() {
  const addresses = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family !== "IPv4" || entry.internal) continue;
      addresses.push(entry.address);
    }
  }
  const preferred =
    addresses.find((ip) => ip.startsWith("192.168.")) ??
    addresses.find((ip) => ip.startsWith("10.")) ??
    addresses[0];
  if (!preferred) return null;
  const port = new URL(WEB_URL).port || "3000";
  return `http://${preferred}:${port}`;
}

export async function launchBrowser({ fakeMedia = false } = {}) {
  const args = ["--no-sandbox", "--disable-dev-shm-usage"];
  if (fakeMedia) {
    // Cấp quyền camera tự động + nguồn video tổng hợp thay cho webcam thật.
    args.push("--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream");
  }
  return puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: "new",
    args,
  });
}

export async function openPage(browser, width, { auth = false, locale = "vi" } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });

  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/Failed to load resource.*404/.test(text)) return;
    errors.push(`console: ${text}`);
  });

  const token = auth ? accessToken() : "";
  await page.evaluateOnNewDocument(
    (data) => {
      localStorage.clear();
      localStorage.setItem("fitvision_locale", data.locale);
      if (!data.auth) return;
      localStorage.setItem("fitvision_access_token", data.token);
      localStorage.setItem("fitvision_refresh_token", "qa-refresh-token");
      localStorage.setItem("fitvision_auth", "true");
      localStorage.setItem("fitvision_user_data", JSON.stringify(data.user));
    },
    { auth, token, locale, user: QA_USER },
  );

  return { page, errors };
}

export async function waitForServer(url, { attempts = 30, delay = 1000 } = {}) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (response.ok) return;
    } catch {
      // chưa sẵn sàng
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new Error(
    `Không kết nối được ${url}. Chạy API (8000) và web (3000) trước khi test.`,
  );
}

export function createReporter() {
  const results = [];
  const report = (name, pass, detail = "") => {
    results.push({ name, pass, detail });
    console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  };
  const finish = () => {
    const failed = results.filter((item) => !item.pass);
    console.log(`\nTOTAL ${results.length}, FAIL ${failed.length}`);
    for (const item of failed) {
      console.log(` - ${item.name}${item.detail ? ` — ${item.detail}` : ""}`);
    }
    if (failed.length) process.exitCode = 1;
  };
  return { report, finish };
}
