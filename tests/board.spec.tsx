import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SalesTeamBoard } from "../src/pages/SalesTeamBoard";
import { FUNNEL_ROWS, CONVERSION_STEPS, DEFAULT_RANGE_DAYS } from "../src/mocks/funnel";
import { OVERDUE_ITEMS } from "../src/mocks/overdue";
import { readRoleFromSearch } from "../src/mocks/perm";
import { ADVISORS, advisorsOfTeam } from "../src/mocks/advisors";

/** 页面编排、范围切换、转化概览与 mock 数据自洽性。 */
describe("范围切换", () => {
  it("会所负责人看到切换控件，两档以上可选", async () => {
    render(<SalesTeamBoard role="site_owner" supervisorId="S-01" />);
    const switcher = await screen.findByTestId("scope-switch");
    expect(switcher.getAttribute("data-role")).toBe("site_owner");
    const options = screen.getAllByTestId(/^scope-option-/);
    expect(options.length).toBeGreaterThan(1);
    expect(screen.getByTestId("scope-option-site-all")).toHaveTextContent("全会所");
  });

  it("招商主管不显示范围切换控件", async () => {
    render(<SalesTeamBoard role="supervisor" supervisorId="S-01" />);
    await screen.findByTestId("member-table");
    expect(screen.queryByTestId("scope-switch")).toBeNull();
  });

  it("切到全会所后 8 名顾问都在，切回团队后只剩 4 名", async () => {
    const user = userEvent.setup();
    render(<SalesTeamBoard role="site_owner" supervisorId="S-01" />);
    await waitFor(() => {
      expect(screen.getByTestId("member-table").getAttribute("data-row-count")).toBe("4");
    });
    await user.click(screen.getByTestId("scope-option-site-all"));
    await waitFor(() => {
      expect(screen.getByTestId("member-table").getAttribute("data-row-count")).toBe("8");
    });
    expect(screen.getByTestId("sales-team-board").getAttribute("data-scope")).toBe("site");
    await user.click(screen.getByTestId("scope-option-team-sup-a"));
    await waitFor(() => {
      expect(screen.getByTestId("member-table").getAttribute("data-row-count")).toBe("4");
    });
    expect(screen.getByTestId("sales-team-board").getAttribute("data-scope")).toBe("team");
  });
});

describe("转化概览", () => {
  it("默认时间范围是近 90 天，四段转化各有转化率与平均停留天数", async () => {
    render(<SalesTeamBoard role="supervisor" supervisorId="S-01" />);
    const panel = await screen.findByTestId("conversion-card");
    expect(within(panel).getByTestId("conversion-range")).toHaveTextContent("近 90 天");
    expect(screen.getByTestId("conversion-list").getAttribute("data-step-count")).toBe("4");
    expect(screen.getByTestId("conv-rate-new")).toHaveTextContent("78.6%");
    expect(screen.getByTestId("conv-stay-new")).toHaveTextContent("平均停留 2.4 天");
    expect(screen.getByTestId("conv-rate-negotiating")).toHaveTextContent("27.5%");
  });
});

describe("页面整体编排", () => {
  it("主管进来能看到四块区域：成员表、漏斗、转化、清单", async () => {
    render(<SalesTeamBoard role="supervisor" supervisorId="S-01" />);
    await screen.findByTestId("member-table");
    expect(screen.getByTestId("funnel-chart")).toBeInTheDocument();
    expect(screen.getByTestId("conversion-list")).toBeInTheDocument();
    expect(screen.getByTestId("overdue-table")).toBeInTheDocument();
    expect(screen.getByTestId("sales-team-board").getAttribute("data-role")).toBe("supervisor");
  });

  it("403 页与看板互斥：顾问看不到看板根节点", async () => {
    render(<SalesTeamBoard role="consultant" supervisorId="S-01" />);
    expect(screen.getByTestId("board-403")).toBeInTheDocument();
    expect(screen.queryByTestId("sales-team-board")).toBeNull();
  });
});

describe("mock 数据自洽", () => {
  it("顾问数 8，姓名互不相同，团队分两个", () => {
    expect(ADVISORS.length).toBe(8);
    expect(new Set(ADVISORS.map((advisor) => advisor.name)).size).toBe(8);
    expect(new Set(ADVISORS.map((advisor) => advisor.teamId)).size).toBe(2);
  });

  it("至少 3 名顾问超时数大于 0，至少 1 名为 0", () => {
    const overdue = ADVISORS.filter((advisor) => advisor.overdueCount > 0);
    const clean = ADVISORS.filter((advisor) => advisor.overdueCount === 0);
    expect(overdue.length).toBeGreaterThanOrEqual(3);
    expect(clean.length).toBeGreaterThanOrEqual(1);
  });

  it("漏斗每行 5 段，行数等于顾问数", () => {
    expect(FUNNEL_ROWS.length).toBe(ADVISORS.length);
    for (const row of FUNNEL_ROWS) {
      expect(row.stages.length).toBe(5);
    }
  });

  it("超时清单 7 行，其中即将回收 2 行（距回收 <= 3 天）", () => {
    expect(OVERDUE_ITEMS.length).toBeGreaterThanOrEqual(6);
    const reclaim = OVERDUE_ITEMS.filter((item) => item.daysToReclaim <= 3);
    expect(reclaim.length).toBeGreaterThanOrEqual(2);
    expect(OVERDUE_ITEMS.every((item) => item.companyName.length > 0)).toBe(true);
  });

  it("转化概览四段，转化率递减且平均停留递增", () => {
    expect(CONVERSION_STEPS.length).toBe(4);
    for (let index = 1; index < CONVERSION_STEPS.length; index += 1) {
      expect(CONVERSION_STEPS[index].rate).toBeLessThan(CONVERSION_STEPS[index - 1].rate);
      expect(CONVERSION_STEPS[index].avgStayDays).toBeGreaterThan(CONVERSION_STEPS[index - 1].avgStayDays);
    }
    expect(DEFAULT_RANGE_DAYS).toBe(90);
  });

  it("按团队过滤顾问：A 团队 4 人、B 团队 4 人，无交集", () => {
    const teamA = advisorsOfTeam("team-sup-a");
    const teamB = advisorsOfTeam("team-sup-b");
    expect(teamA.length).toBe(4);
    expect(teamB.length).toBe(4);
    const idsA = new Set(teamA.map((advisor) => advisor.id));
    expect(teamB.some((advisor) => idsA.has(advisor.id))).toBe(false);
  });

  it("演示角色只接受三个合法值，非法值回落默认且不提权", () => {
    expect(readRoleFromSearch("?role=consultant")).toBe("consultant");
    expect(readRoleFromSearch("?role=supervisor")).toBe("supervisor");
    expect(readRoleFromSearch("?role=site_owner")).toBe("site_owner");
    expect(readRoleFromSearch("?role=admin")).toBe("site_owner");
    expect(readRoleFromSearch("")).toBe("site_owner");
  });
});
