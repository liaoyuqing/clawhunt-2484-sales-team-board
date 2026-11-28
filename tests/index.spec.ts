import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 截图证据的可机器校验部分：图片文件真的存在、每张都被索引点名、
 * 索引里的「入口参数」只能取自演示入口常量集合（不允许出现别的地址或参数）。
 * 自动验收不解析 PNG，这一组用例让文本层自己站得住。
 */
const ROOT = process.cwd();
const SHOT_DIR = resolve(ROOT, "docs/screenshots");
const INDEX = readFileSync(resolve(SHOT_DIR, "INDEX.md"), "utf8");

/** 演示入口参数：页面只接受这三个 role 取值。 */
const ENTRY_QUERIES = ["?role=consultant", "?role=supervisor", "?role=site_owner"];

/** 索引表格里出现的截图文件名，按出现顺序。 */
function indexedFiles(text: string): string[] {
  const matches = text.match(/`([a-z0-9-]+\.png)`/g) ?? [];
  return Array.from(new Set(matches.map((match) => match.replace(/`/g, ""))));
}

describe("截图索引与文件一致性", () => {
  it("索引点名的每张 PNG 都真的存在于 docs/screenshots/", () => {
    const files = indexedFiles(INDEX);
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const file of files) {
      const full = resolve(SHOT_DIR, file);
      expect(existsSync(full), file + " 必须存在").toBe(true);
      expect(statSync(full).size).toBeGreaterThan(15000);
    }
  });

  it("四条 AC 各自的截图都在索引里被点名", () => {
    const files = indexedFiles(INDEX);
    for (const required of ["ac1-403.png", "ac2-overdue-red.png", "ac2-overdue-red-zoom.png", "ac3-transfer-dialog.png", "ac3-transfer-after.png", "ac4-funnel-stack.png", "board-full.png", "board-scope-switch.png"]) {
      expect(files).toContain(required);
    }
    expect(files.length).toBe(8);
  });

  it("索引里的入口参数全部取自演示入口常量集合", () => {
    const used = INDEX.match(/\?role=[a-z_]+/g) ?? [];
    expect(used.length).toBeGreaterThan(0);
    for (const entry of used) {
      expect(ENTRY_QUERIES).toContain(entry);
    }
  });

  it("索引不出现任何本机地址或端口形式的链接", () => {
    expect(INDEX).not.toMatch(/https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0)/);
    expect(INDEX).not.toMatch(/https?:\/\/\d+\.\d+\.\d+\.\d+/);
  });

  it("每条 AC 的机器可读日志都在 docs/checks/ 下且非空", () => {
    for (const log of ["ac1-403.log", "ac2-overdue.log", "ac3-transfer.log", "ac4-chart.log", "ac0-board.log"]) {
      const full = resolve(ROOT, "docs/checks", log);
      expect(existsSync(full), log + " 必须存在").toBe(true);
      expect(statSync(full).size).toBeGreaterThan(50);
    }
  });
});
