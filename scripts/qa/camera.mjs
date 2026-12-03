import {
  WEB_URL,
  createReporter,
  lanOrigin,
  launchBrowser,
  openPage,
  waitForServer,
} from "./config.mjs";

/**
 * Kiểm thử luồng camera + MediaPipe của /session ở 4 nhánh:
 *  1. Camera hoạt động (Chrome fake device) → video phát, MediaPipe nạp xong.
 *  2. Người dùng từ chối quyền camera → thông báo "chưa cấp quyền" + nút thử lại.
 *  3. Trang mở qua http LAN (không phải localhost) → thông báo cần HTTPS.
 *  4. CDN MediaPipe bị chặn → thông báo không tải được MediaPipe.
 *
 * Chạy: npm run qa:camera (API 8000 + web 3000 phải đang chạy).
 */

const SESSION_PATH = "/session?workout=beginner-full-body-30";

const MESSAGES = {
  insecure: "Camera chỉ hoạt động trên HTTPS hoặc localhost",
  permission: "Bạn chưa cấp quyền camera",
  load: "Không tải được MediaPipe",
};

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};

/**
 * QA user đang có gói AI hết hạn (isValid: false) nên /session sẽ hiện paywall
 * thay vì bật camera. Stub endpoint validity để test đúng nhánh camera.
 * Đồng thời có thể chặn CDN để test nhánh lỗi tải MediaPipe.
 */
async function preparePage(page, { blockCdn = false } = {}) {
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);

  page.on("request", (request) => {
    const url = request.url();

    if (blockCdn && /cdn\.jsdelivr\.net/.test(url)) {
      request.abort("blockedbyclient").catch(() => {});
      return;
    }

    if (/\/api\/billing\/subscription\/validity/.test(url)) {
      if (request.method() === "OPTIONS") {
        request
          .respond({ status: 204, headers: CORS_HEADERS })
          .catch(() => {});
        return;
      }
      request
        .respond({
          status: 200,
          contentType: "application/json",
          headers: { ...CORS_HEADERS, "cache-control": "no-store" },
          body: JSON.stringify({
            status: true,
            message: "QA stub",
            data: { isValid: true },
          }),
        })
        .catch(() => {});
      return;
    }

    request.continue().catch(() => {});
  });
}

async function openSession(
  browser,
  { auth = true, width = 390, blockCdn = false } = {},
) {
  const { page, errors } = await openPage(browser, width, { auth });
  await preparePage(page, { blockCdn });
  return { page, errors };
}

async function gotoSession(page, base = WEB_URL) {
  await page.goto(`${base}${SESSION_PATH}`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
}

/** Chờ một trong các thông báo lỗi camera xuất hiện trong nội dung trang. */
async function waitForMessage(page, text, timeout = 60_000) {
  try {
    await page.waitForFunction(
      (needle) => document.body.innerText.includes(needle),
      { timeout, polling: 500 },
      text,
    );
    return true;
  } catch {
    return false;
  }
}

async function hasMessage(page, text) {
  return page.evaluate(
    (needle) => document.body.innerText.includes(needle),
    text,
  );
}

async function retryButtonVisible(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("button")].some(
      (button) => button.innerText.trim() === "Thử lại",
    ),
  );
}

async function waitForLiveVideo(page, timeout = 60_000) {
  try {
    await page.waitForFunction(
      () => {
        const video = document.querySelector("video");
        return Boolean(
          video &&
            video.srcObject instanceof MediaStream &&
            video.videoWidth > 0 &&
            !video.paused,
        );
      },
      { timeout, polling: 500 },
    );
    return true;
  } catch {
    return false;
  }
}

async function videoState(page) {
  return page.evaluate(() => {
    const video = document.querySelector("video");
    const stream = video?.srcObject instanceof MediaStream ? video.srcObject : null;
    return {
      hasVideo: Boolean(video),
      width: video?.videoWidth ?? 0,
      height: video?.videoHeight ?? 0,
      paused: video?.paused ?? true,
      liveTracks: stream
        ? stream.getTracks().filter((track) => track.readyState === "live").length
        : 0,
      canvas: Boolean(document.querySelector("canvas")),
      poseLoaded: typeof window.Pose === "function",
      scriptLoaded: Boolean(
        document.querySelector(
          'script[src*="cdn.jsdelivr.net/npm/@mediapipe/pose"]',
        ),
      ),
    };
  });
}

async function videoFacing(page) {
  return page.evaluate(() => {
    const video = document.querySelector("video");
    return {
      facing: video?.dataset.facing ?? "",
      transform: video ? getComputedStyle(video).transform : "",
    };
  });
}

async function main() {
  await waitForServer(`${WEB_URL}/`);
  const { report, finish } = createReporter();
  let browser;

  try {
    // ---------------------------------------------------------------------
    // 1. Camera hoạt động với fake device
    // ---------------------------------------------------------------------
    browser = await launchBrowser({ fakeMedia: true });
    {
      const { page } = await openSession(browser);
      await gotoSession(page);
      const live = await waitForLiveVideo(page);
      const state = await videoState(page);

      report("camera OK: video phát", live, `${state.width}x${state.height}, paused=${state.paused}`);
      report("camera OK: có track đang chạy", state.liveTracks > 0, `tracks=${state.liveTracks}`);
      report("camera OK: MediaPipe nạp được", state.poseLoaded && state.scriptLoaded);
      report("camera OK: có canvas vẽ skeleton", state.canvas);
      const errorShown = (
        await Promise.all(Object.values(MESSAGES).map((text) => hasMessage(page, text)))
      ).some(Boolean);
      report("camera OK: không hiện thông báo lỗi", !errorShown);
      await page.close();
    }

    // ---------------------------------------------------------------------
    // 1b. Đổi camera trước/sau (giả lập điện thoại Android)
    // ---------------------------------------------------------------------
    // Mở browser mới: fake camera của Chrome đôi khi chưa nhả thiết bị ngay
    // sau khi đóng trang trước, làm lần xin camera kế tiếp bị treo.
    await browser.close();
    browser = await launchBrowser({ fakeMedia: true });
    {
      const { page } = await openSession(browser);
      await page.setUserAgent(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      );
      // Fake device của Chrome chỉ có 1 camera → khai báo thêm 1 camera trước
      // để nút "Đổi camera" xuất hiện như trên điện thoại thật.
      await page.evaluateOnNewDocument(() => {
        const original = navigator.mediaDevices.enumerateDevices.bind(
          navigator.mediaDevices,
        );
        Object.defineProperty(navigator.mediaDevices, "enumerateDevices", {
          configurable: true,
          value: async () => {
            const devices = await original().catch(() => []);
            const cameras = devices.filter(
              (device) => device.kind === "videoinput",
            );
            if (cameras.length > 1) return devices;
            return [
              ...devices,
              {
                deviceId: "qa-front-camera",
                groupId: "qa-group",
                kind: "videoinput",
                label: "QA front camera",
                toJSON() {
                  return this;
                },
              },
            ];
          },
        });
      });
      await gotoSession(page);

      const live = await waitForLiveVideo(page);
      const rear = await videoFacing(page);
      report(
        "đổi camera: mobile mặc định camera sau",
        live && rear.facing === "environment",
        rear.facing,
      );
      report(
        "đổi camera: camera sau không lật gương",
        rear.transform === "none",
        rear.transform,
      );

      const button = await page
        .waitForSelector('button[aria-label="Đổi camera"]', {
          timeout: 15_000,
        })
        .catch(() => null);
      report("đổi camera: có nút Đổi camera", Boolean(button));

      if (button) {
        await button.click();
        const switched = await page
          .waitForFunction(
            () => {
              const video = document.querySelector("video");
              return Boolean(
                video?.dataset.facing === "user" &&
                  video.srcObject instanceof MediaStream &&
                  video.videoWidth > 0 &&
                  !video.paused,
              );
            },
            { timeout: 60_000, polling: 500 },
          )
          .then(() => true)
          .catch(() => false);

        const front = await videoFacing(page);
        report(
          "đổi camera: chuyển sang camera trước",
          switched && front.facing === "user",
          front.facing,
        );
        report(
          "đổi camera: camera trước lật gương",
          front.transform !== "none",
          front.transform,
        );

        const errorShown = (
          await Promise.all(
            Object.values(MESSAGES).map((text) => hasMessage(page, text)),
          )
        ).some(Boolean);
        report("đổi camera: không hiện thông báo lỗi", !errorShown);
      }

      await page.close();
    }

    // ---------------------------------------------------------------------
    // 2. Người dùng từ chối quyền camera
    // ---------------------------------------------------------------------
    await browser.close();
    browser = await launchBrowser();
    {
      const { page } = await openSession(browser);
      await page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, "mediaDevices", {
          configurable: true,
          value: {
            getUserMedia: () =>
              Promise.reject(
                new DOMException("Permission denied", "NotAllowedError"),
              ),
          },
        });
      });
      await gotoSession(page);

      const shown = await waitForMessage(page, MESSAGES.permission);
      report("quyền bị từ chối: hiện đúng thông báo", shown);
      report("quyền bị từ chối: có nút Thử lại", await retryButtonVisible(page));
      report(
        "quyền bị từ chối: không hiện lỗi HTTPS",
        !(await hasMessage(page, MESSAGES.insecure)),
      );
      await page.close();
    }

    // ---------------------------------------------------------------------
    // 3. Mở qua http LAN → không phải secure context
    // ---------------------------------------------------------------------
    {
      const lan = lanOrigin();
      let base = WEB_URL;
      let mode = "giả lập (localhost + isSecureContext=false)";

      if (lan) {
        try {
          const response = await fetch(`${lan}/`, {
            signal: AbortSignal.timeout(5000),
          });
          if (response.ok) {
            base = lan;
            mode = `LAN thật (${lan})`;
          }
        } catch {
          // firewall/không truy cập được → dùng giả lập bên dưới
        }
      }

      const { page } = await openSession(browser);
      if (base === WEB_URL) {
        await page.evaluateOnNewDocument(() => {
          try {
            Object.defineProperty(window, "isSecureContext", {
              configurable: true,
              get: () => false,
            });
          } catch {
            // trình duyệt không cho ghi đè — bỏ qua, test sẽ fail rõ ràng
          }
        });
      }
      await gotoSession(page, base);

      const shown = await waitForMessage(page, MESSAGES.insecure);
      const secureContext = await page.evaluate(() => window.isSecureContext);
      report(`không bảo mật: hiện đúng thông báo [${mode}]`, shown);
      report("không bảo mật: isSecureContext = false", secureContext === false);
      report("không bảo mật: có nút Thử lại", await retryButtonVisible(page));
      await page.close();
    }

    // ---------------------------------------------------------------------
    // 4. CDN MediaPipe bị chặn
    // ---------------------------------------------------------------------
    await browser.close();
    browser = await launchBrowser({ fakeMedia: true });
    {
      const { page } = await openSession(browser, { blockCdn: true });
      await gotoSession(page);

      const shown = await waitForMessage(page, MESSAGES.load);
      const state = await videoState(page);
      report("CDN bị chặn: hiện đúng thông báo", shown);
      report("CDN bị chặn: không mở camera", state.liveTracks === 0);
      report("CDN bị chặn: có nút Thử lại", await retryButtonVisible(page));
      await page.close();
    }
  } catch (error) {
    report("chạy bộ test camera", false, error.message.slice(0, 160));
  } finally {
    await browser?.close();
    finish();
  }
}

await main();
