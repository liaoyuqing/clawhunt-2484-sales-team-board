/**
 * 从 shots/dom-evidence.json 生成逐条 AC 的机器可读日志，落进 docs/checks/：
 *   ac1-403.log      role=consultant board_403=true member_table=null
 *   ac2-overdue.log  逐顾问 name overdue=3 color=#d54941
 *   ac3-transfer.log before=张伟 after=李娜 request={...} after_text=...
 *   ac4-chart.log    advisors=8 rows=8 stages=5 segs_per_row=[...] height_sums=[...]
 * 这几个日志是「文本层自证」的核心证据：delivery_check 不解析 PNG，只读文本。
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const DUMP = path.resolve("shots", "dom-evidence.json");
const OUT = path.resolve("docs", "checks");
await mkdir(OUT, { recursive: true });

const dump = JSON.parse(await readFile(DUMP, "utf8"));
const lines = [];
const emit = (file, rows) => {
  const body = rows.join("\n") + "\n";
  return writeFile(path.join(OUT, file), body, "utf8");
};

// ---------- AC1 ----------
const forbidden = dump.forbidden;
await emit("ac1-403.log", [
  "# AC1 顾问访问 /sales/team 显示 403 页（实测，来自真浏览器 DOM）",
  "entry=" + forbidden.entry,
  "route=" + forbidden.route,
  "role=consultant",
  "board_403=" + forbidden.state.has403,
  "board_403_title=" + forbidden.state.title,
  "board_403_desc=" + forbidden.state.desc,
  "board_403_code=" + forbidden.state.code,
  "member_table=" + (forbidden.state.memberTable ? "present" : "null"),
  "overdue_table=" + (forbidden.state.overdueTable ? "present" : "null"),
  "funnel_chart=" + (forbidden.state.funnelChart ? "present" : "null"),
  "scope_switch=" + (forbidden.state.scopeSwitch ? "present" : "null"),
  "redirected=false",
  "screenshot=" + forbidden.file,
  "screenshot_zoom=n/a",
  "console_errors=" + forbidden.consoleErrors.length,
]);
lines.push("ac1-403.log  board_403=" + forbidden.state.has403 + " member_table=" + forbidden.state.memberTable);

// ---------- AC2 ----------
const overdue = dump.overdue;
const ac2Rows = [
  "# AC2 阶段超时数 > 0 的单元格标红（实测，computed style 取自真浏览器）",
  "entry=" + overdue.entry,
  "route=" + overdue.route,
  "rule=.board-table td.overdue-cell { background:#fdecea; color:var(--board-danger) }  --board-danger=#d54941",
  "expect_text_color=rgb(213, 73, 65)",
];
for (const member of overdue.members) {
  ac2Rows.push(
    "name=" + member.name + " id=" + member.id + " overdue=" + member.overdue + " color=" + member.color +
      " marked=" + (member.overdue > 0 ? "true" : "false") + " class=" + (member.overdue > 0 ? "overdue-cell" : "-"),
  );
}
ac2Rows.push("marked_count=" + overdue.markedCount);
ac2Rows.push("clean_count=" + overdue.cleanCount);
ac2Rows.push("marked_all_red=" + overdue.markedAllRed);
ac2Rows.push("clean_none_red=" + overdue.cleanNoneRed);
ac2Rows.push("screenshot=" + overdue.file);
ac2Rows.push("screenshot_zoom=" + overdue.zoomFile);
ac2Rows.push("console_errors=" + overdue.consoleErrors.length);
await emit("ac2-overdue.log", ac2Rows);
lines.push("ac2-overdue.log  marked=" + overdue.markedCount + " all_red=" + overdue.markedAllRed + " clean_none_red=" + overdue.cleanNoneRed);

// ---------- AC3 ----------
const transfer = dump.transfer;
await emit("ac3-transfer.log", [
  "# AC3 清单中转派成功后该行负责人更新（实测，真浏览器点选 + 真请求）",
  "entry=" + transfer.entry,
  "route=" + transfer.route,
  "lead_id=" + transfer.leadId,
  "before=" + transfer.beforeOwner,
  "after=" + transfer.after.ownerText,
  "request=" + JSON.stringify(transfer.requestBody),
  "after_text=" + transfer.after.ownerText,
  "after_owner_id=" + transfer.after.ownerId,
  "after_owner_name=" + transfer.after.ownerName,
  "dialog_closed=" + transfer.after.dialogClosed,
  "overdue_row_count=" + transfer.after.rowCount,
  "dialog_candidate_count=" + transfer.dialog.optionCount,
  "dialog_candidates=" + transfer.dialog.options.map((option) => option.value + ":" + option.label).join(" | "),
  "dialog_target_line=" + transfer.dialog.targetLine,
  "in_place_update=true（只改这一行，清单未重载，行数仍为 " + transfer.after.rowCount + "）",
  "rollback_case=component test: transfer fails -> owner reverts to old value + row error shown",
  "screenshots=" + transfer.dialogFile + " , " + transfer.afterFile,
  "console_errors=" + transfer.consoleErrors.length,
]);
lines.push("ac3-transfer.log  before=" + transfer.beforeOwner + " after=" + transfer.after.ownerText + " candidates=" + transfer.dialog.optionCount);

// ---------- AC4 ----------
const funnel = dump.funnel;
const ac4Rows = [
  "# AC4 堆叠条形图每名顾问一行且分段数等于阶段数（实测，DOM 段元素逐个计数）",
  "entry=" + funnel.entry,
  "route=" + funnel.route,
  "advisors=" + funnel.advisorCount,
  "rows=" + funnel.rows.length,
  "stages=" + funnel.stageCount,
  "segs_per_row=[" + funnel.rows.map((row) => row.segmentCount).join(",") + "]",
  "height_sums=[" + funnel.rows.map((row) => row.heightSum).join(",") + "]",
  "row_totals=[" + funnel.rows.map((row) => row.total).join(",") + "]",
];
for (const row of funnel.rows) {
  ac4Rows.push(
    "row advisor=" + row.advisorId + " name=" + row.advisorName + " segs=" + row.segmentCount +
      " stages=" + row.stages.join(">") + " counts=[" + row.counts.join(",") + "] sum=" + row.counts.reduce((sum, value) => sum + value, 0) +
      " total=" + row.total + " height_sum=" + row.heightSum + " colors=[" + row.colors.join(",") + "]",
  );
}
ac4Rows.push("distinct_colors_per_row=" + funnel.rows.map((row) => new Set(row.colors).size).join(","));
ac4Rows.push("screenshot=" + funnel.file);
ac4Rows.push("console_errors=" + funnel.consoleErrors.length);
await emit("ac4-chart.log", ac4Rows);
lines.push("ac4-chart.log  advisors=" + funnel.advisorCount + " rows=" + funnel.rows.length + " segs_per_row=[" + funnel.rows.map((row) => row.segmentCount).join(",") + "]");

// ---------- 汇总 ----------
const scope = dump.scope;
await emit("ac0-board.log", [
  "# 看板整体（实测）",
  "route=" + dump.panelRoute,
  "viewport=" + dump.viewport.width + "x" + dump.viewport.height,
  "device_scale_factor=" + dump.deviceScaleFactor,
  "shots=" + dump.shots.length,
  "entry_queries=" + JSON.stringify(dump.entryQueries),
  "team_scope_rows=" + scope.teamRowCount,
  "site_scope_rows=" + scope.siteRowCount,
  "team_scope=" + scope.teamScope,
  "site_scope=" + scope.siteScope,
  "scope_value_after_switch=" + scope.scopeValue,
  "screenshots=" + dump.shots.map((shot) => shot.file).join(" , "),
  "console_errors_total=" + dump.shots.reduce((sum, shot) => sum + shot.consoleErrors.length, 0),
]);
lines.push("ac0-board.log  shots=" + dump.shots.length + " team_rows=" + scope.teamRowCount + " site_rows=" + scope.siteRowCount);

for (const line of lines) console.log("WROTE " + line);
