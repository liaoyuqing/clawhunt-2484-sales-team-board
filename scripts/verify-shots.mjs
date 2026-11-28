/**
 * 复核截图与画面里的数值：PNG 魔数与字节数、控制台错误数、
 * 403 页确实没有表格、超时单元格真红且无超时的不红、
 * 转派后行内负责人换人、漏斗每行段数等于阶段数且段高和等于条高。
 * 末行输出 VERIFY_SHOTS=PASS 或 FAIL。
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const DUMP = path.resolve("shots", "dom-evidence.json");
const dump = JSON.parse(await readFile(DUMP, "utf8"));
const byName = new Map(dump.shots.map((shot) => [shot.name, shot]));

const REQUIRED = [
  "ac1-403",
  "ac2-overdue-red",
  "ac2-overdue-red-zoom",
  "ac3-transfer-dialog",
  "ac3-transfer-after",
  "ac4-funnel-stack",
  "board-full",
  "board-scope-switch",
];

let failed = 0;
const ok = (message) => console.log("OK   " + message);
const bad = (message) => {
  failed += 1;
  console.log("FAIL " + message);
};
const check = (condition, message) => (condition ? ok(message) : bad(message));

// ---------- 0) 每张图都是 PNG、够大、无控制台错误 ----------
for (const name of REQUIRED) {
  const shot = byName.get(name);
  if (!shot) {
    bad(name + " 缺失于 dom-evidence.json");
    continue;
  }
  const info = await stat(path.resolve(shot.file));
  const head = (await readFile(path.resolve(shot.file))).subarray(0, 8).toString("hex");
  check(head === "89504e470d0a1a0a", name + " 是 PNG（魔数 " + head + "），字节数 " + info.size);
  check(info.size > 15000, name + " 字节数 > 15000（实际 " + info.size + "）");
  check(shot.consoleErrors.length === 0, name + " 控制台错误数 = 0（实际 " + shot.consoleErrors.length + "）");
}
check(dump.shots.length === REQUIRED.length, "PNG 数量 = " + REQUIRED.length + "（实际 " + dump.shots.length + "）");
check(dump.viewport.width === 1440 && dump.viewport.height === 1080, "视口 1440x1080");
check(dump.deviceScaleFactor === 2, "设备像素比 = 2");

// ---------- AC1：顾问访问渲染 403 页 ----------
const forbidden = dump.forbidden;
check(forbidden.state.has403, "AC1：board-403 存在");
check(forbidden.state.title === "无权访问", "AC1：标题是「无权访问」（实际 " + forbidden.state.title + "）");
check(forbidden.state.desc === "该页面仅招商主管与会所负责人可访问", "AC1：说明文案逐字一致（实际 " + forbidden.state.desc + "）");
check(forbidden.state.code === "403", "AC1：页面显示状态码 403");
check(!forbidden.state.memberTable, "AC1：403 页没有成员表");
check(!forbidden.state.overdueTable, "AC1：403 页没有超时清单");
check(!forbidden.state.funnelChart, "AC1：403 页没有漏斗图");
check(!forbidden.state.scopeSwitch, "AC1：403 页没有范围切换控件");
check(forbidden.entry === "?role=consultant", "AC1：入口参数是 ?role=consultant");
check(forbidden.route.startsWith("/sales/team"), "AC1：是就地渲染而非重定向（地址仍是 " + forbidden.route + "）");

// ---------- AC2：超时数 > 0 的单元格标红 ----------
const overdue = dump.overdue;
const marked = overdue.members.filter((member) => member.overdue > 0);
const clean = overdue.members.filter((member) => member.overdue === 0);
check(marked.length >= 3, "AC2：至少 3 名顾问超时数 > 0（实际 " + marked.length + "：" + marked.map((member) => member.name + "=" + member.overdue).join(" ") + "）");
check(clean.length >= 1, "AC2：至少 1 名顾问超时数 = 0 作反向对照（" + clean.map((member) => member.name).join(",") + "）");
check(
  marked.every((member) => member.color === "rgb(213, 73, 65)"),
  "AC2：所有超时单元格文字色为 rgb(213, 73, 65)（" + marked.map((member) => member.name + "=" + member.color).join(" ") + "）",
);
check(overdue.markedAllRed, "AC2：标记全体判红");
check(overdue.cleanNoneRed, "AC2：超时数为 0 的单元格不带 overdue-cell 且不是红色");
check(overdue.markedCount === marked.length, "AC2：标红行数 " + overdue.markedCount + " 与超时 > 0 的顾问数 " + marked.length + " 一致");

// ---------- AC3：转派后行内负责人就地更新 ----------
const transfer = dump.transfer;
check(transfer.beforeOwner !== "", "AC3：转派前负责人非空（" + transfer.beforeOwner + "）");
check(transfer.beforeOwner === "张伟", "AC3：转派前负责人是张伟（实际 " + transfer.beforeOwner + "）");
check(transfer.dialog.dialog, "AC3：转派弹窗已打开");
check(transfer.dialog.optionCount === 3, "AC3：下拉只列同团队另 3 名顾问（实际 " + transfer.dialog.optionCount + "）");
check(
  transfer.dialog.options.every((option) => ["A-02", "A-03", "A-04"].includes(option.value)),
  "AC3：下拉候选 = A 团队除本人外三人（" + transfer.dialog.options.map((option) => option.value).join(",") + "）",
);
check(transfer.after.ownerId === "A-03", "AC3：转派后负责人 id 变成 A-03（实际 " + transfer.after.ownerId + "）");
check(transfer.after.ownerText === "王强", "AC3：转派后行内显示新顾问名「王强」（实际 " + transfer.after.ownerText + "）");
check(transfer.after.ownerName === "王强", "AC3：行的 data-owner-name 同步为「王强」");
check(transfer.after.dialogClosed, "AC3：转派成功后弹窗关闭");
check(transfer.after.rowCount === 7, "AC3：清单行数仍是 7（就地更新，未整体重载）");
check(
  transfer.requestBody.leadId === "L-1042" && transfer.requestBody.toAdvisorId === "A-03",
  "AC3：请求体 {leadId:L-1042,toAdvisorId:A-03} 与界面操作一致",
);

// ---------- AC4：每名顾问一行、分段数等于阶段数 ----------
const funnel = dump.funnel;
check(funnel.stageCount === 5, "AC4：阶段数 = 5（实际 " + funnel.stageCount + "）");
check(funnel.advisorCount === 8, "AC4：顾问数 = 8（实际 " + funnel.advisorCount + "）");
check(funnel.rows.length === funnel.advisorCount, "AC4：漏斗行数 " + funnel.rows.length + " 等于顾问数 " + funnel.advisorCount);
check(
  funnel.rows.every((row) => row.segmentCount === 5 && row.renderedSegments === 5),
  "AC4：每行分段数都是 5（" + funnel.rows.map((row) => row.segmentCount).join(",") + "）",
);
check(
  funnel.rows.every((row) => row.stages.join(",") === "new,contacted,visited,negotiating,signed"),
  "AC4：每行五段顺序都是 新线索→已联系→已到访→洽谈中→已签约",
);
check(
  funnel.rows.every((row) => row.counts.reduce((sum, value) => sum + value, 0) === row.total),
  "AC4：每行分段数值之和等于该行线索总数（" + funnel.rows.map((row) => row.total).join(",") + "）",
);
check(
  funnel.rows.every((row) => row.heightSum === 120),
  "AC4：每行分段高度之和等于条高 120（" + funnel.rows.map((row) => row.heightSum).join(",") + "）",
);
check(
  funnel.rows.every((row) => new Set(row.colors).size === 5),
  "AC4：每行五段五色互不相同",
);

// ---------- 范围切换 ----------
const scope = dump.scope;
check(scope.teamRowCount === 4, "范围切换：主管 A 团队 4 行（实际 " + scope.teamRowCount + "）");
check(scope.siteRowCount === 8, "范围切换：全会所 8 行（实际 " + scope.siteRowCount + "）");
check(scope.teamScope === "team", "范围切换：切换前 scope=team（实际 " + scope.teamScope + "）");
check(scope.siteScope === "site", "范围切换：切到全会所后 scope=site（实际 " + scope.siteScope + "）");
check(scope.switchedRowCount === 4, "范围切换：再切到主管 B 团队后 4 行（实际 " + scope.switchedRowCount + "）");
check(scope.scopeValue === "team-sup-b", "范围切换：再切到主管 B 团队后选中项为 team-sup-b（实际 " + scope.scopeValue + "）");

// ---------- 成员表金额口径 ----------
const members = dump.shots.find((shot) => shot.name === "board-full").state.members;
const first = members.find((member) => member.id === "A-01");
check(first.amountCents === 1234500, "金额：A-01 的原始值 1234500 分（实际 " + first.amountCents + "）");
check(first.amountText === "12,345", "金额：1234500 分显示为 12,345（实际 " + first.amountText + "）");
check(first.holdingText === "42 / 50", "持有线索数显示为「42 / 50」（实际 " + first.holdingText + "）");

console.log("SHOTS=" + dump.shots.length + " FAILED=" + failed);
console.log(failed === 0 ? "VERIFY_SHOTS=PASS" : "VERIFY_SHOTS=FAIL");
process.exit(failed === 0 ? 0 : 1);
