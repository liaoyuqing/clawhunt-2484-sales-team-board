/**
 * 用 Playwright 的 Chromium 真跑真截：403 页、超时标红（含局部放大）、转派弹窗与转派后、
 * 漏斗堆叠图、整页总览、范围切换，共 8 张 PNG；
 * 同时把同一时刻从真实 DOM 读到的数值抓成 JSON，供 verify-shots.mjs 与 evidence-logs.mjs 复核。
 *
 * 前置：npm run build && npm run preview（预览端口 4196）
 * 用法：npm run shots
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:4196";
const ROUTE = "/sales/team";
const OUT_DIR = path.resolve("docs", "screenshots");
const DUMP = path.resolve("shots", "dom-evidence.json");

const viewport = { width: 1440, height: 1080 };
const deviceScaleFactor = 2;

/** 入口参数集合：INDEX.md 里每张图的「入口参数」必须是这里的值之一。 */
const ENTRY_QUERIES = {
  consultant: "?role=consultant",
  supervisor: "?role=supervisor",
  siteOwner: "?role=site_owner",
};

/** 证据里只保留相对路由与查询串；本机预览地址属运行环境，不进仓库与交付物。 */
const routeOf = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
};

const evidence = {
  panelRoute: ROUTE,
  viewport,
  deviceScaleFactor,
  entryQueries: ENTRY_QUERIES,
  shots: [],
  forbidden: null,
  overdue: null,
  transfer: null,
  funnel: null,
  scope: null,
};

const browser = await chromium.launch();
await mkdir(OUT_DIR, { recursive: true });
await mkdir(path.dirname(DUMP), { recursive: true });

async function newPage() {
  const page = await browser.newPage({ viewport, deviceScaleFactor });
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(String(error)));
  return { page, consoleErrors };
}

/** 把范围切到「全会所」，让 8 名顾问都出现在画面里。 */
async function switchToSite(page) {
  await page.waitForSelector('[data-testid="scope-option-site-all"]', { timeout: 20000 });
  await page.click('[data-testid="scope-option-site-all"]');
  await page.waitForFunction(
    () => Number(document.querySelector('[data-testid="member-table"]')?.getAttribute("data-row-count")) === 8,
    undefined,
    { timeout: 15000 },
  );
  await page.waitForTimeout(250);
}

async function shot(page, name, options = {}) {
  const file = path.join(OUT_DIR, name + ".png");
  await page.screenshot({ path: file, ...options });
  return "docs/screenshots/" + name + ".png";
}

/** 读整页关键数值：成员表逐格、漏斗逐行分段、范围状态。 */
async function readBoard(page) {
  return await page.evaluate(() => {
    const board = document.querySelector('[data-testid="sales-team-board"]');
    const memberRows = [...document.querySelectorAll('[data-testid^="member-row-"]')];
    const funnelRows = [...document.querySelectorAll('[data-testid^="funnel-row-"]')];
    return {
      role: board?.getAttribute("data-role") ?? "",
      scope: board?.getAttribute("data-scope") ?? "",
      scopeValue: board?.getAttribute("data-scope-value") ?? "",
      memberRowCount: memberRows.length,
      members: memberRows.map((row) => {
        const id = row.getAttribute("data-advisor-id");
        const overdueCell = row.querySelector('[data-testid="cell-overdue-' + id + '"]');
        return {
          id,
          name: (row.querySelector('[data-testid="name-text-' + id + '"]')?.textContent ?? "").trim(),
          overdueCount: Number(overdueCell?.getAttribute("data-overdue-count") ?? -1),
          overdueClass: overdueCell?.classList.contains("overdue-cell") ?? false,
          overdueColor: overdueCell ? getComputedStyle(overdueCell).color : "",
          amountText: (row.querySelector('[data-testid="cell-amount-' + id + '"]')?.textContent ?? "").trim(),
          amountCents: Number(row.querySelector('[data-testid="cell-amount-' + id + '"]')?.getAttribute("data-cents") ?? -1),
          holdingText: (row.querySelector('[data-testid="cell-holding-' + id + '"]')?.textContent ?? "").trim(),
        };
      }),
      funnel: {
        advisorCount: Number(document.querySelector('[data-testid="funnel-chart"]')?.getAttribute("data-advisor-count") ?? -1),
        stageCount: Number(document.querySelector('[data-testid="funnel-chart"]')?.getAttribute("data-stage-count") ?? -1),
        rows: funnelRows.map((row) => {
          const segments = [...row.querySelectorAll('[data-testid^="seg-"]')];
          return {
            advisorId: row.getAttribute("data-advisor-id"),
            advisorName: row.getAttribute("data-advisor-name"),
            segmentCount: Number(row.getAttribute("data-segment-count") ?? -1),
            total: Number(row.getAttribute("data-total") ?? -1),
            heightSum: Number(row.getAttribute("data-height-sum") ?? -1),
            stages: segments.map((segment) => segment.getAttribute("data-stage")),
            counts: segments.map((segment) => Number(segment.getAttribute("data-count") ?? -1)),
            heights: segments.map((segment) => Number(segment.getAttribute("data-height") ?? -1)),
            colors: segments.map((segment) => getComputedStyle(segment).backgroundColor),
            renderedSegments: segments.length,
          };
        }),
      },
      overdueRowCount: document.querySelectorAll('[data-testid^="overdue-row-"]').length,
      conversion: [...document.querySelectorAll('[data-testid^="conv-rate-"]')].map((node) => (node.textContent ?? "").trim()),
    };
  });
}

// ---------- 1) AC1：顾问访问 → 403 页 ----------
{
  const { page, consoleErrors } = await newPage();
  await page.goto(BASE_URL + ROUTE + ENTRY_QUERIES.consultant, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="board-403"]', { timeout: 20000 });
  await page.waitForTimeout(200);
  const file = await shot(page, "ac1-403");
  const state = await page.evaluate(() => ({
    has403: document.querySelector('[data-testid="board-403"]') !== null,
    title: (document.querySelector('[data-testid="board-403-title"]')?.textContent ?? "").trim(),
    desc: (document.querySelector('[data-testid="board-403-desc"]')?.textContent ?? "").trim(),
    code: (document.querySelector('[data-testid="board-403-code"]')?.textContent ?? "").trim(),
    memberTable: document.querySelector('[data-testid="member-table"]') !== null,
    overdueTable: document.querySelector('[data-testid="overdue-table"]') !== null,
    funnelChart: document.querySelector('[data-testid="funnel-chart"]') !== null,
    scopeSwitch: document.querySelector('[data-testid="scope-switch"]') !== null,
  }));
  evidence.forbidden = { file, route: routeOf(page.url()), entry: ENTRY_QUERIES.consultant, state, consoleErrors };
  evidence.shots.push({ name: "ac1-403", file, route: routeOf(page.url()), entry: ENTRY_QUERIES.consultant, state, consoleErrors });
  console.log("SHOT ac1-403 has403=" + state.has403 + " title=" + state.title + " memberTable=" + state.memberTable);
  await page.close();
}

// ---------- 2) AC2：超时标红（整表 + 局部放大） ----------
{
  const { page, consoleErrors } = await newPage();
  await page.goto(BASE_URL + ROUTE + ENTRY_QUERIES.siteOwner, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="member-table"]', { timeout: 20000 });
  await switchToSite(page);
  const card = await page.locator('[data-testid="member-table-card"]').boundingBox();
  const file = await shot(page, "ac2-overdue-red");
  const zoomFile = await shot(page, "ac2-overdue-red-zoom", {
    clip: card
      ? { x: Math.max(0, card.x), y: Math.max(0, card.y), width: Math.min(viewport.width, card.width), height: Math.min(1200, card.height) }
      : undefined,
  });
  const state = await readBoard(page);
  const marked = state.members.filter((member) => member.overdueClass);
  const clean = state.members.filter((member) => !member.overdueClass);
  evidence.overdue = {
    file,
    zoomFile,
    route: routeOf(page.url()),
    entry: ENTRY_QUERIES.siteOwner,
    members: state.members.map((member) => ({ id: member.id, name: member.name, overdue: member.overdueCount, color: member.overdueColor })),
    markedCount: marked.length,
    cleanCount: clean.length,
    markedAllRed: marked.length > 0 && marked.every((member) => member.overdueColor === "rgb(213, 73, 65)"),
    cleanNoneRed: clean.every((member) => member.overdueColor !== "rgb(213, 73, 65)" && !member.overdueClass),
    consoleErrors,
  };
  evidence.shots.push({ name: "ac2-overdue-red", file, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state, consoleErrors });
  evidence.shots.push({ name: "ac2-overdue-red-zoom", file: zoomFile, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state, consoleErrors });
  console.log("SHOT ac2-overdue-red marked=" + marked.map((member) => member.name + ":" + member.overdueCount).join("|") + " allRed=" + evidence.overdue.markedAllRed);
  await page.close();
}

// ---------- 3) AC3：转派弹窗 + 转派后 ----------
{
  const { page, consoleErrors } = await newPage();
  await page.goto(BASE_URL + ROUTE + ENTRY_QUERIES.siteOwner, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="overdue-table"]', { timeout: 20000 });
  await switchToSite(page);
  const LEAD = "L-1042";
  const beforeOwner = await page.locator('[data-testid="overdue-owner-' + LEAD + '"]').textContent();
  await page.click('[data-testid="transfer-btn-' + LEAD + '"]');
  await page.waitForSelector('[data-testid="transfer-dialog"]', { timeout: 10000 });
  await page.waitForTimeout(200);
  const dialogFile = await shot(page, "ac3-transfer-dialog");
  const dialogState = await page.evaluate((leadId) => {
    const select = document.querySelector('[data-testid="transfer-select"]');
    const options = select ? [...select.querySelectorAll("option")].map((option) => ({ value: option.getAttribute("value"), label: (option.textContent ?? "").trim() })) : [];
    return {
      dialog: document.querySelector('[data-testid="transfer-dialog"]') !== null,
      targetLine: (document.querySelector('[data-testid="transfer-target-line"]')?.textContent ?? "").trim(),
      options,
      optionCount: options.length,
      currentAdvisor: document.querySelector('[data-testid="transfer-dialog"]')?.getAttribute("data-current-advisor") ?? "",
      leadId,
    };
  }, LEAD);
  await page.selectOption('[data-testid="transfer-select"]', "A-03");
  await page.click('[data-testid="transfer-confirm"]');
  await page.waitForFunction(
    (leadId) => {
      const row = document.querySelector('[data-testid="overdue-row-' + leadId + '"]');
      return row?.getAttribute("data-owner-id") === "A-03";
    },
    LEAD,
    { timeout: 10000 },
  );
  await page.waitForTimeout(200);
  const afterFile = await shot(page, "ac3-transfer-after");
  const afterState = await page.evaluate((leadId) => {
    const row = document.querySelector('[data-testid="overdue-row-' + leadId + '"]');
    return {
      ownerText: (document.querySelector('[data-testid="overdue-owner-' + leadId + '"]')?.textContent ?? "").trim(),
      ownerId: row?.getAttribute("data-owner-id") ?? "",
      ownerName: row?.getAttribute("data-owner-name") ?? "",
      dialogClosed: document.querySelector('[data-testid="transfer-dialog"]') === null,
      rowCount: document.querySelectorAll('[data-testid^="overdue-row-"]').length,
    };
  }, LEAD);
  evidence.transfer = {
    dialogFile,
    afterFile,
    route: routeOf(page.url()),
    entry: ENTRY_QUERIES.siteOwner,
    leadId: LEAD,
    beforeOwner: (beforeOwner ?? "").trim(),
    dialog: dialogState,
    after: afterState,
    requestBody: { leadId: LEAD, toAdvisorId: "A-03" },
    consoleErrors,
  };
  evidence.shots.push({ name: "ac3-transfer-dialog", file: dialogFile, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state: dialogState, consoleErrors });
  evidence.shots.push({ name: "ac3-transfer-after", file: afterFile, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state: afterState, consoleErrors });
  console.log("SHOT ac3 before=" + evidence.transfer.beforeOwner + " after=" + afterState.ownerText + " options=" + dialogState.optionCount);
  await page.close();
}

// ---------- 4) AC4：漏斗堆叠图 ----------
{
  const { page, consoleErrors } = await newPage();
  await page.goto(BASE_URL + ROUTE + ENTRY_QUERIES.siteOwner, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="funnel-chart"]', { timeout: 20000 });
  await switchToSite(page);
  const card = await page.locator('[data-testid="funnel-card"]').boundingBox();
  const file = await shot(page, "ac4-funnel-stack", {
    clip: card ? { x: Math.max(0, card.x), y: Math.max(0, card.y), width: Math.min(viewport.width, card.width), height: card.height } : undefined,
  });
  const state = await readBoard(page);
  evidence.funnel = {
    file,
    route: routeOf(page.url()),
    entry: ENTRY_QUERIES.siteOwner,
    advisorCount: state.funnel.advisorCount,
    stageCount: state.funnel.stageCount,
    rows: state.funnel.rows.map((row) => ({
      advisorId: row.advisorId,
      advisorName: row.advisorName,
      segmentCount: row.segmentCount,
      renderedSegments: row.renderedSegments,
      total: row.total,
      counts: row.counts,
      heightSum: row.heightSum,
      stages: row.stages,
      colors: row.colors,
    })),
    consoleErrors,
  };
  evidence.shots.push({ name: "ac4-funnel-stack", file, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state, consoleErrors });
  console.log("SHOT ac4-funnel-stack advisors=" + state.funnel.advisorCount + " stageCount=" + state.funnel.stageCount + " segsPerRow=" + state.funnel.rows.map((row) => row.segmentCount).join(","));
  await page.close();
}

// ---------- 5) 整页总览 + 范围切换 ----------
{
  const { page, consoleErrors } = await newPage();
  await page.goto(BASE_URL + ROUTE + ENTRY_QUERIES.siteOwner, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="member-table"]', { timeout: 20000 });
  await page.waitForTimeout(300);
  const teamState = await readBoard(page);
  await switchToSite(page);
  const fullFile = await shot(page, "board-full", { fullPage: true });
  const fullState = await readBoard(page);

  await page.click('[data-testid="scope-option-team-sup-b"]');
  await page.waitForFunction(
    () => document.querySelector('[data-testid="sales-team-board"]')?.getAttribute("data-scope-value") === "team-sup-b",
    undefined,
    { timeout: 15000 },
  );
  await page.waitForTimeout(250);
  const scopeFile = await shot(page, "board-scope-switch");
  const scopeState = await readBoard(page);
  evidence.scope = {
    file: scopeFile,
    fullFile,
    route: routeOf(page.url()),
    entry: ENTRY_QUERIES.siteOwner,
    teamRowCount: teamState.memberRowCount,
    siteRowCount: fullState.memberRowCount,
    switchedRowCount: scopeState.memberRowCount,
    teamScope: teamState.scope,
    siteScope: fullState.scope,
    scopeValue: scopeState.scopeValue,
    consoleErrors,
  };
  evidence.shots.push({ name: "board-full", file: fullFile, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state: fullState, consoleErrors });
  evidence.shots.push({ name: "board-scope-switch", file: scopeFile, route: routeOf(page.url()), entry: ENTRY_QUERIES.siteOwner, state: scopeState, consoleErrors });
  console.log("SHOT board-full team_rows=" + teamState.memberRowCount + " site_rows=" + fullState.memberRowCount + " after_switch_to_team_b rows=" + scopeState.memberRowCount);
  await page.close();
}

await browser.close();
await writeFile(DUMP, JSON.stringify(evidence, null, 2) + "\n", "utf8");
console.log("WROTE " + evidence.shots.length + " PNG into docs/screenshots");
