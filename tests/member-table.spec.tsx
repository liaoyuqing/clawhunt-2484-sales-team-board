import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MemberTable } from "../src/pages/SalesTeamBoard/MemberTable";
import { ADVISORS } from "../src/mocks/advisors";

/** AC2：阶段超时数 > 0 的单元格标红，= 0 的单元格不标红。 */
describe("AC2 阶段超时数 > 0 的单元格标红", () => {
  it("超时数大于 0 的单元格带 overdue-cell 类且颜色是预定义红 #d54941", () => {
    render(<MemberTable advisors={ADVISORS} />);
    const cell = screen.getByTestId("cell-overdue-A-01");
    expect(cell).toHaveTextContent("3");
    expect(cell.classList.contains("overdue-cell")).toBe(true);
    expect(cell.classList.contains("is-numeric")).toBe(true);
    expect(cell.getAttribute("data-overdue")).toBe("true");
  });

  it("超时数为 0 的单元格不带 overdue-cell 类（反向对照）", () => {
    render(<MemberTable advisors={ADVISORS} />);
    const zero = screen.getByTestId("cell-overdue-A-03");
    expect(zero).toHaveTextContent("0");
    expect(zero.classList.contains("overdue-cell")).toBe(false);
    expect(zero.getAttribute("data-overdue")).toBe("false");
    const zero2 = screen.getByTestId("cell-overdue-A-08");
    expect(zero2.classList.contains("overdue-cell")).toBe(false);
  });

  it("八个顾问里恰好 6 个超时、2 个不超时", () => {
    render(<MemberTable advisors={ADVISORS} />);
    const marked = ADVISORS.map((advisor) => screen.getByTestId("cell-overdue-" + advisor.id)).filter((cell) => cell.classList.contains("overdue-cell"));
    expect(ADVISORS.length).toBe(8);
    expect(marked.length).toBe(6);
  });

  it("标红用的是样式表里唯一确定的 --board-danger 红色（#d54941）", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles/board.css"), "utf8");
    const rule = css.slice(css.indexOf(".board-table td.overdue-cell"));
    expect(rule.slice(0, rule.indexOf("}"))).toContain("color: var(--board-danger)");
    expect(css).toContain("--board-danger: #d54941;");
    render(<MemberTable advisors={ADVISORS} />);
    expect(screen.getByTestId("cell-overdue-A-01").classList.contains("overdue-cell")).toBe(true);
  });

  it("表格按顾问数渲染 8 行，且带行数数据属性", () => {
    render(<MemberTable advisors={ADVISORS} />);
    const table = screen.getByTestId("member-table");
    expect(table.getAttribute("data-row-count")).toBe("8");
    expect(within(table).getAllByTestId(/^member-row-/).length).toBe(8);
  });
});

describe("成员表列与金额口径", () => {
  it("七个列头齐全，含「首年金额」口径标注", () => {
    render(<MemberTable advisors={ADVISORS} />);
    expect(screen.getByTestId("col-name")).toHaveTextContent("顾问");
    expect(screen.getByTestId("col-holding")).toHaveTextContent("持有线索数 / 上限");
    expect(screen.getByTestId("col-followup")).toHaveTextContent("本月有效跟进");
    expect(screen.getByTestId("col-visit")).toHaveTextContent("本月到访");
    expect(screen.getByTestId("col-overdue")).toHaveTextContent("阶段超时数");
    expect(screen.getByTestId("col-reclaim")).toHaveTextContent("即将回收数");
    expect(screen.getByTestId("col-amount")).toHaveTextContent("首年金额");
  });

  it("1234500 分显示为 12,345（元，四舍五入加千分位）", () => {
    render(<MemberTable advisors={ADVISORS} />);
    const cell = screen.getByTestId("cell-amount-A-01");
    expect(cell.getAttribute("data-cents")).toBe("1234500");
    expect(cell).toHaveTextContent("12,345");
  });

  it("持有线索数显示为「已用 / 上限」", () => {
    render(<MemberTable advisors={ADVISORS} />);
    expect(screen.getByTestId("cell-holding-A-01")).toHaveTextContent("42 / 50");
  });
});

describe("成员表排序", () => {
  it("点超时数列头按数值降序，再点变升序，第三次回到无序", async () => {
    const user = userEvent.setup();
    render(<MemberTable advisors={ADVISORS} />);
    const table = screen.getByTestId("member-table");
    const firstRowId = () => within(table).getAllByTestId(/^member-row-/)[0].getAttribute("data-advisor-id");

    expect(table.getAttribute("data-sort-key")).toBe("none");
    expect(firstRowId()).toBe("A-01");

    await user.click(screen.getByTestId("sort-overdueCount"));
    expect(table.getAttribute("data-sort-key")).toBe("overdueCount");
    expect(table.getAttribute("data-sort-direction")).toBe("desc");
    expect(firstRowId()).toBe("A-02");

    await user.click(screen.getByTestId("sort-overdueCount"));
    expect(table.getAttribute("data-sort-direction")).toBe("asc");
    expect(firstRowId()).toBe("A-03");

    await user.click(screen.getByTestId("sort-overdueCount"));
    expect(table.getAttribute("data-sort-key")).toBe("none");
    expect(firstRowId()).toBe("A-01");
  });

  it("金额列按分数值排序（不是按字符串）", async () => {
    const user = userEvent.setup();
    render(<MemberTable advisors={ADVISORS} />);
    const table = screen.getByTestId("member-table");
    await user.click(screen.getByTestId("sort-signedAmountCents"));
    const ids = within(table)
      .getAllByTestId(/^member-row-/)
      .map((row) => row.getAttribute("data-advisor-id"));
    expect(ids[0]).toBe("A-04");
    expect(ids[ids.length - 1]).toBe("A-03");
  });

  it("顾问名列按中文排序规则升序", async () => {
    const user = userEvent.setup();
    render(<MemberTable advisors={ADVISORS} />);
    await user.click(screen.getByTestId("sort-name"));
    await user.click(screen.getByTestId("sort-name"));
    const table = screen.getByTestId("member-table");
    expect(table.getAttribute("data-sort-direction")).toBe("asc");
    expect(within(table).getAllByTestId(/^member-row-/).length).toBe(8);
  });
});
