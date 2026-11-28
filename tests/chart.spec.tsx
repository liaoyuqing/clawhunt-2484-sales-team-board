import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildStackRow, buildStackRows, segmentCountOf, STAGE_COUNT } from "../src/lib/chart";
import { FunnelChart } from "../src/pages/SalesTeamBoard/FunnelChart";
import { FUNNEL_ROWS } from "../src/mocks/funnel";
import { ADVISORS } from "../src/mocks/advisors";
import { STAGE_ORDER } from "../src/types/board";

/** AC4：每名顾问一行，分段数等于阶段数，段高之和等于线索总数。 */
describe("lib/chart.ts buildStackRow 纯函数", () => {
  it("阶段数常量是 5，分段数与之相等", () => {
    expect(STAGE_COUNT).toBe(5);
    expect(STAGE_ORDER.length).toBe(5);
    const row = buildStackRow(FUNNEL_ROWS[0], 120);
    expect(segmentCountOf(row)).toBe(5);
  });

  it("分段顺序与阶段顺序一致，缺项补 0", () => {
    const row = buildStackRow(
      { advisorId: "X-01", advisorName: "示例", stages: [{ stage: "new", count: 4 }, { stage: "signed", count: 1 }] },
      100,
    );
    expect(row.segments.map((segment) => segment.stage)).toEqual(["new", "contacted", "visited", "negotiating", "signed"]);
    expect(row.segments.map((segment) => segment.count)).toEqual([4, 0, 0, 0, 1]);
    expect(row.total).toBe(5);
  });

  it("段高之和严格等于传入的总高度（末段补齐舍入误差）", () => {
    for (const input of FUNNEL_ROWS) {
      const row = buildStackRow(input, 137);
      expect(row.heightSum).toBe(137);
      const sum = row.segments.reduce((total, segment) => total + segment.height, 0);
      expect(Math.round(sum * 100) / 100).toBe(137);
    }
  });

  it("段高与线索数成正比：数量翻倍则高度约翻倍", () => {
    const row = buildStackRow(
      { advisorId: "X-02", advisorName: "示例", stages: [{ stage: "new", count: 10 }, { stage: "contacted", count: 20 }] },
      90,
    );
    const [first, second] = row.segments;
    expect(first.height).toBe(30);
    expect(second.height).toBe(60);
  });

  it("线索总数为 0 时每段高度都是 0，不产生 NaN", () => {
    const row = buildStackRow({ advisorId: "X-03", advisorName: "空", stages: [] }, 120);
    expect(row.total).toBe(0);
    expect(row.segments.every((segment) => segment.height === 0)).toBe(true);
    expect(row.segments.every((segment) => segment.ratio === 0)).toBe(true);
    expect(Number.isNaN(row.heightSum)).toBe(false);
  });

  it("每段带阶段配色，五段五色互不相同", () => {
    const row = buildStackRow(FUNNEL_ROWS[0], 120);
    const colors = row.segments.map((segment) => segment.color);
    expect(new Set(colors).size).toBe(5);
  });

  it("批量构建保持入参行序", () => {
    const rows = buildStackRows(FUNNEL_ROWS, 120);
    expect(rows.map((row) => row.advisorId)).toEqual(FUNNEL_ROWS.map((row) => row.advisorId));
  });
});

describe("AC4 堆叠条形图每名顾问一行且分段数等于阶段数", () => {
  it("行数等于顾问数（8），每行 5 段", () => {
    render(<FunnelChart rows={FUNNEL_ROWS} />);
    const chart = screen.getByTestId("funnel-chart");
    expect(chart.getAttribute("data-advisor-count")).toBe("8");
    expect(chart.getAttribute("data-stage-count")).toBe("5");
    const rows = screen.getAllByTestId(/^funnel-row-/);
    expect(rows.length).toBe(8);
    for (const row of rows) {
      expect(row.getAttribute("data-segment-count")).toBe("5");
    }
  });

  it("每行的段元素实际渲染 5 个，且阶段各不相同", () => {
    render(<FunnelChart rows={FUNNEL_ROWS} />);
    for (const advisor of ADVISORS) {
      const row = screen.getByTestId("funnel-row-" + advisor.id);
      const segments = row.querySelectorAll('[data-testid^="seg-"]');
      expect(segments.length).toBe(5);
      const stages = Array.from(segments).map((segment) => segment.getAttribute("data-stage"));
      expect(stages).toEqual(["new", "contacted", "visited", "negotiating", "signed"]);
    }
  });

  it("每段高度之和等于该顾问线索总数（几何自洽）", () => {
    render(<FunnelChart rows={FUNNEL_ROWS} />);
    for (const advisor of ADVISORS) {
      const row = screen.getByTestId("funnel-row-" + advisor.id);
      const total = Number(row.getAttribute("data-total"));
      expect(Number(row.getAttribute("data-height-sum"))).toBe(120);
      expect(total).toBeGreaterThan(0);
      const counts = Array.from(row.querySelectorAll('[data-testid^="seg-"]')).map((segment) => Number(segment.getAttribute("data-count")));
      expect(counts.reduce((sum, value) => sum + value, 0)).toBe(total);
    }
  });

  it("图例列出五个阶段名", () => {
    render(<FunnelChart rows={FUNNEL_ROWS} />);
    expect(screen.getByTestId("funnel-legend").getAttribute("data-stage-count")).toBe("5");
    expect(screen.getByTestId("legend-new")).toHaveTextContent("新线索");
    expect(screen.getByTestId("legend-signed")).toHaveTextContent("已签约");
  });
});
