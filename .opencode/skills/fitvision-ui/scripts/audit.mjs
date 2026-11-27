#!/usr/bin/env node
/**
 * FitVision UI audit — quét tĩnh, zero-dependency.
 *
 *   node .opencode/skills/fitvision-ui/scripts/audit.mjs
 *   node .opencode/skills/fitvision-ui/scripts/audit.mjs apps/web/app/admin/billing
 *   node .opencode/skills/fitvision-ui/scripts/audit.mjs --json
 *
 * Exit code 1 nếu có FAIL.
 * Thêm "ui-audit-ignore" trong dòng để bỏ qua dòng đó.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const cwd = process.cwd();
const argv = process.argv.slice(2);
const jsonMode = argv.includes("--json");
const getArg = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = argv[index + 1];
  return value && !value.startsWith("--") ? value : true;
};
const SET = String(getArg("set", "admin"));
const VALUE_FLAGS = new Set(["--set"]);
const positional = argv.filter((arg, index) => {
  if (arg.startsWith("--")) return false;
  return !VALUE_FLAGS.has(argv[index - 1]);
});

const DEFAULT_SCOPES = ["apps/web/app/admin", "apps/web/components/admin"];
const DEFAULT_SCOPES_APP = ["apps/web/app", "apps/web/components"];
const scopes = (
  positional.length
    ? positional
    : SET === "app"
      ? DEFAULT_SCOPES_APP
      : DEFAULT_SCOPES
).map((p) => resolve(cwd, p));

/** Khi quét trang khách hàng, bỏ qua khu vực admin để không đếm trùng. */
const inAdminArea = (rel) =>
  /apps\/web\/app\/admin\//.test(rel) ||
  /apps\/web\/components\/admin\//.test(rel);

const EXTENSIONS = new Set([".tsx", ".ts"]);
const SKIP_DIRS = new Set(["node_modules", ".next", "dist", "coverage"]);

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(full, out);
    } else if (EXTENSIONS.has(extname(name))) {
      out.push(full);
    }
  }
  return out;
}

const files = [...new Set(scopes.flatMap((s) => walk(s)))];

const COLOR_GROUPS = {
  ai: "purple|violet|fuchsia|indigo|pink",
  drift:
    "blue|green|red|yellow|orange|teal|cyan|sky|lime|emerald|rose|amber|slate|gray|zinc|neutral|stone",
};
const utility = (group) =>
  new RegExp(
    `\\b(?:bg|text|border|ring|from|via|to|fill|stroke|divide|outline|placeholder|accent|caret|shadow)-(?:${group})-\\d{2,3}\\b`,
  );

const LINE_RULES = [
  {
    id: "no-gradient",
    severity: "fail",
    re: /\b(?:bg|from|via|to)-(?:gradient|linear|radial|conic)/,
    message: "Gradient utility",
    hint: "Dùng nền phẳng bg-background / bg-card, nhấn bằng border hoặc shadow.",
  },
  {
    id: "no-ai-palette",
    severity: "fail",
    re: utility(COLOR_GROUPS.ai),
    message: "Màu ngoài brand (purple/violet/pink/indigo/fuchsia)",
    hint: "Dùng --primary, --primary-strong hoặc --accent.",
  },
  {
    id: "no-glass",
    severity: "fail",
    re: /\bbackdrop-blur\b/,
    message: "Glassmorphism (backdrop-blur)",
    hint: "Chỉ dùng cho overlay dialog; còn lại bg-card + border + shadow-md.",
  },
  {
    id: "no-emoji",
    severity: "fail",
    re: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u,
    message: "Emoji dùng làm icon",
    hint: "Dùng lucide-react, h-4 w-4 / h-5 w-5.",
  },
  {
    id: "no-low-contrast-gray",
    severity: "fail",
    re: /\btext-(?:gray|slate|zinc|neutral|stone)-(?:300|400|500)\b/,
    message: "Xám nhạt, lệch tông và thường dưới 4.5:1",
    hint: "Dùng text-muted-foreground (#6f675c).",
  },
  {
    id: "no-important",
    severity: "fail",
    re: /!important/,
    message: "!important",
    hint: "Sửa specificity hoặc thêm variant, không dùng !important.",
  },
  {
    id: "no-placeholder-data",
    severity: "fail",
    re: /(?:Lorem ipsum|John Doe|Jane Doe|Acme Corp|example\.com)/i,
    message: "Dữ liệu giả trong UI",
    hint: "Dùng dữ liệu API hoặc empty state thật.",
  },
  {
    id: "no-transition-all",
    severity: "warn",
    re: /\btransition-all\b/,
    message: "transition-all",
    hint: "Dùng transition-colors / transition-shadow / transition-[width].",
  },
  {
    id: "no-raw-hex",
    severity: "warn",
    re: /#[0-9a-fA-F]{3,8}\b/,
    message: "Mã màu hex trong component",
    hint: "Dùng var(--*) hoặc class semantic.",
  },
  {
    id: "no-rgb-hsl",
    severity: "warn",
    re: /\b(?:rgba?|hsla?)\(/,
    message: "Màu rgb/hsl inline",
    hint: "Dùng token màu.",
  },
  {
    id: "no-off-scale-value",
    severity: "warn",
    re: /\b(?:rounded|shadow|text|leading|tracking|bg|border)-\[[^\]]+\]/,
    message: "Giá trị ngoài design scale",
    hint: "Ưu tiên rounded-lg/xl/2xl, shadow-sm/md, text-xs/sm/base.",
  },
  {
    id: "no-tiny-text",
    severity: "warn",
    re: /\btext-\[(?:9|10|11)px\]/,
    message: "Body text dưới 12px",
    hint: "Dùng text-xs; nếu là nhãn chart phải có tooltip/legend bổ trợ.",
  },
  {
    id: "palette-drift",
    severity: "warn",
    re: utility(COLOR_GROUPS.drift),
    message: "Dùng palette Tailwind thay vì token semantic",
    hint: "Chấp nhận trong admin-stat-card.tsx; nơi khác nên map về token.",
  },
  {
    id: "inline-color",
    severity: "warn",
    re: /style=\{\{[^}]*(?:color|background|borderColor)\s*:/,
    message: "Màu inline trong style",
    hint: "Dùng class hoặc CSS variable.",
  },
  {
    id: "en-locale-format",
    severity: "warn",
    re: /(?:toLocaleString|toLocaleDateString|Intl\.NumberFormat)\(\s*['"]en/,
    message: "Format theo locale en",
    hint: "Dùng helper trong lib/format.ts (vi-VN).",
  },
  {
    id: "ai-copy",
    severity: "warn",
    re: /(?:Elevate your|Seamless experience|Unlock the power|Game-?changer|Revolutionize|Supercharge|Effortlessly|Cutting-edge|state-of-the-art)/i,
    message: "Copy kiểu marketing template",
    hint: "Viết câu cụ thể theo ngữ cảnh quản trị.",
  },
];

const STRUCTURE_CHECKS = [
  {
    id: "page-header",
    severity: "fail",
    test: (src) => src.includes("AdminPageHeader"),
    message: "Trang không dùng AdminPageHeader",
  },
  {
    id: "loading-state",
    severity: "fail",
    test: (src) => /Skeleton|animate-pulse/.test(src),
    message: "Thiếu loading state",
  },
  {
    id: "error-state",
    severity: "fail",
    test: (src) => /AdminErrorState|isError|error\b/.test(src),
    message: "Thiếu error state",
  },
  {
    id: "empty-state",
    severity: "fail",
    test: (src) => /AdminEmptyState|length\s*===\s*0|\.length\s*<\s*1/.test(src),
    message: "Thiếu empty state",
  },
  {
    id: "table-overflow",
    severity: "fail",
    test: (src) =>
      !src.includes("<Table") || /overflow-x-auto/.test(src),
    message: "Bảng không nằm trong overflow-x-auto",
  },
  {
    id: "i18n",
    severity: "warn",
    test: (src) => /useI18n|\bt\(/.test(src),
    message: "Trang không dùng i18n",
  },
];

const findings = [];

for (const file of files) {
  const rel = relative(cwd, file).replaceAll("\\", "/");
  if (SET === "app" && inAdminArea(rel)) continue;
  const source = readFileSync(file, "utf8");
  const lines = source.split(/\r?\n/);

  lines.forEach((line, index) => {
    if (/ui-audit-ignore/.test(line)) return;
    for (const rule of LINE_RULES) {
      if (rule.re.test(line)) {
        findings.push({
          file: rel,
          line: index + 1,
          rule: rule.id,
          severity: rule.severity,
          message: rule.message,
          hint: rule.hint,
          excerpt: line.trim().slice(0, 120),
        });
      }
    }
  });

  const isAdminPage = /apps\/web\/app\/admin\/(?:.+\/)?page\.tsx$/.test(rel);
  if (isAdminPage) {
    for (const check of STRUCTURE_CHECKS) {
      if (!check.test(source)) {
        findings.push({
          file: rel,
          line: 1,
          rule: check.id,
          severity: check.severity,
          message: check.message,
          hint: "Xem references/page-recipes.md",
          excerpt: "(toàn file)",
        });
      }
    }
  }
}

const order = { fail: 0, warn: 1 };
findings.sort(
  (a, b) =>
    order[a.severity] - order[b.severity] ||
    a.file.localeCompare(b.file) ||
    a.line - b.line,
);

const fails = findings.filter((f) => f.severity === "fail");
const warns = findings.filter((f) => f.severity === "warn");

if (jsonMode) {
  console.log(
    JSON.stringify(
      {
        scopes: scopes.map((s) => relative(cwd, s).replaceAll("\\", "/")),
        files: files.length,
        fail: fails.length,
        warn: warns.length,
        findings,
      },
      null,
      2,
    ),
  );
} else {
  console.log("FitVision UI audit");
  console.log(
    `scope: ${scopes.map((s) => relative(cwd, s).replaceAll("\\", "/")).join(", ")}`,
  );
  console.log(`files: ${files.length}`);
  console.log("");

  const print = (list, label) => {
    if (!list.length) return;
    console.log(`${label} (${list.length})`);
    for (const f of list) {
      console.log(`  ${f.severity === "fail" ? "x" : "!"} ${f.file}:${f.line}  ${f.message} [${f.rule}]`);
      console.log(`      ${f.excerpt}`);
      console.log(`      -> ${f.hint}`);
    }
    console.log("");
  };

  print(fails, "FAIL");
  print(warns, "WARN");

  const byFile = new Map();
  for (const f of findings) {
    const entry = byFile.get(f.file) || { fail: 0, warn: 0 };
    entry[f.severity] += 1;
    byFile.set(f.file, entry);
  }
  console.log("Theo file:");
  for (const [file, counts] of [...byFile.entries()].sort()) {
    console.log(`  ${file}  fail=${counts.fail} warn=${counts.warn}`);
  }
  console.log("");
  console.log(
    fails.length
      ? `KET LUAN: ${fails.length} FAIL, ${warns.length} WARN — chua dat.`
      : `KET LUAN: 0 FAIL, ${warns.length} WARN — dat muc bat buoc.`,
  );
}

process.exit(fails.length ? 1 : 0);
