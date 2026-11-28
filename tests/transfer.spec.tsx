import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { OverdueList } from "../src/pages/SalesTeamBoard/OverdueList";
import { OVERDUE_ITEMS } from "../src/mocks/overdue";
import { ADVISORS } from "../src/mocks/advisors";
import { setTransferFailureMode } from "../src/services/api";

/** AC3：转派成功后该行负责人就地更新；失败回滚 + 错误提示。 */
afterEach(() => {
  setTransferFailureMode(null);
});

function rowOf(leadId: string): HTMLElement {
  return screen.getByTestId("overdue-row-" + leadId);
}

describe("AC3 清单转派后该行负责人更新", () => {
  it("点转派 → 选顾问 → 确认后，该行负责人变成新顾问名", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    expect(screen.getByTestId("overdue-owner-L-1042")).toHaveTextContent("张伟");

    await user.click(screen.getByTestId("transfer-btn-L-1042"));
    expect(screen.getByTestId("transfer-dialog")).toBeInTheDocument();
    expect(screen.getByTestId("transfer-target-line")).toHaveTextContent("青桁智能装备");

    await user.selectOptions(screen.getByTestId("transfer-select"), "A-03");
    await user.click(screen.getByTestId("transfer-confirm"));

    await waitFor(() => {
      expect(screen.getByTestId("overdue-owner-L-1042")).toHaveTextContent("王强");
    });
    expect(rowOf("L-1042").getAttribute("data-owner-id")).toBe("A-03");
    expect(rowOf("L-1042").getAttribute("data-owner-name")).toBe("王强");
    expect(screen.queryByTestId("transfer-dialog")).toBeNull();
  });

  it("更新后旧负责人名字在该行内不再命中", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    await user.click(screen.getByTestId("transfer-btn-L-1042"));
    await user.selectOptions(screen.getByTestId("transfer-select"), "A-02");
    await user.click(screen.getByTestId("transfer-confirm"));
    await waitFor(() => {
      expect(screen.getByTestId("overdue-owner-L-1042")).toHaveTextContent("李娜");
    });
    const row = rowOf("L-1042");
    const ownerCell = screen.getByTestId("overdue-owner-L-1042");
    expect(ownerCell.textContent).toBe("李娜");
    expect(ownerCell.textContent).not.toBe("张伟");
    expect(row.getAttribute("data-owner-id")).toBe("A-02");
  });

  it("就地更新：只换这一行的负责人，其他行与行数都不变（不重载整张清单）", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    const beforeRows = screen.getAllByTestId(/^overdue-row-/).map((row) => row.getAttribute("data-lead-id"));
    await user.click(screen.getByTestId("transfer-btn-L-1042"));
    await user.selectOptions(screen.getByTestId("transfer-select"), "A-03");
    await user.click(screen.getByTestId("transfer-confirm"));
    await waitFor(() => {
      expect(screen.getByTestId("overdue-owner-L-1042")).toHaveTextContent("王强");
    });
    const afterRows = screen.getAllByTestId(/^overdue-row-/).map((row) => row.getAttribute("data-lead-id"));
    expect(afterRows).toEqual(beforeRows);
    expect(screen.getByTestId("overdue-owner-L-1057")).toHaveTextContent("李娜");
    expect(screen.getByTestId("overdue-owner-L-1063")).toHaveTextContent("陈静");
  });

  it("转派下拉只列同一团队的顾问，不含其他团队与本人", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    await user.click(screen.getByTestId("transfer-btn-L-1042"));
    const select = screen.getByTestId("transfer-select");
    const values = Array.from(select.querySelectorAll("option")).map((option) => option.getAttribute("value"));
    expect(values.sort()).toEqual(["A-02", "A-03", "A-04"]);
    expect(select.getAttribute("data-candidate-count")).toBe("3");
    expect(values).not.toContain("A-01");
    expect(values).not.toContain("A-05");
  });
});

describe("AC3 转派失败要有回滚", () => {
  it("请求失败时负责人改回旧值，并给出错误提示", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    setTransferFailureMode("network");
    await user.click(screen.getByTestId("transfer-btn-L-1042"));
    await user.selectOptions(screen.getByTestId("transfer-select"), "A-03");
    await user.click(screen.getByTestId("transfer-confirm"));

    await waitFor(() => {
      expect(screen.getByTestId("transfer-error")).toBeInTheDocument();
    });
    expect(screen.getByTestId("transfer-error").textContent).toContain("转派失败");
    expect(screen.getByTestId("overdue-owner-L-1042")).toHaveTextContent("张伟");
    expect(rowOf("L-1042").getAttribute("data-owner-id")).toBe("A-01");
    expect(screen.getByTestId("row-error-L-1042")).toBeInTheDocument();
  });

  it("失败后弹窗保持打开，可再次确认成功", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    setTransferFailureMode("network");
    await user.click(screen.getByTestId("transfer-btn-L-1057"));
    await user.selectOptions(screen.getByTestId("transfer-select"), "A-03");
    await user.click(screen.getByTestId("transfer-confirm"));
    await waitFor(() => {
      expect(screen.getByTestId("transfer-error")).toBeInTheDocument();
    });
    expect(screen.getByTestId("transfer-dialog")).toBeInTheDocument();

    setTransferFailureMode(null);
    await user.click(screen.getByTestId("transfer-confirm"));
    await waitFor(() => {
      expect(screen.getByTestId("overdue-owner-L-1057")).toHaveTextContent("王强");
    });
    expect(screen.queryByTestId("transfer-dialog")).toBeNull();
  });

  it("点取消关闭弹窗且不改负责人", async () => {
    const user = userEvent.setup();
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    await user.click(screen.getByTestId("transfer-btn-L-1063"));
    await user.click(screen.getByTestId("transfer-cancel"));
    expect(screen.queryByTestId("transfer-dialog")).toBeNull();
    expect(screen.getByTestId("overdue-owner-L-1063")).toHaveTextContent("陈静");
  });
});

describe("清单内容", () => {
  it("七行，含阶段、停留天数或距回收天数", () => {
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    expect(screen.getByTestId("overdue-table").getAttribute("data-row-count")).toBe("7");
    expect(screen.getByTestId("overdue-stage-L-1042")).toHaveTextContent("洽谈中");
    expect(screen.getByTestId("overdue-days-L-1063")).toHaveTextContent("已停留 11 天");
    expect(screen.getByTestId("overdue-days-L-1071")).toHaveTextContent("距回收 2 天");
  });

  it("每行都有转派与查看详情两个操作", () => {
    render(<OverdueList items={OVERDUE_ITEMS} advisors={ADVISORS} />);
    for (const item of OVERDUE_ITEMS) {
      expect(screen.getByTestId("transfer-btn-" + item.leadId)).toHaveTextContent("转派");
      expect(screen.getByTestId("detail-btn-" + item.leadId)).toHaveTextContent("查看详情");
    }
  });
});
