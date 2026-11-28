import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { canViewTeamBoard, scopeOptions, shouldRenderScopeSwitch } from "../src/lib/perm";
import { SalesTeamBoard } from "../src/pages/SalesTeamBoard";

/** AC1：顾问访问 /sales/team 渲染 403 页，且没有成员表。 */
describe("权限判定 lib/perm.ts", () => {
  it("招商主管与会所负责人可看，顾问不可看", () => {
    expect(canViewTeamBoard("supervisor")).toBe(true);
    expect(canViewTeamBoard("site_owner")).toBe(true);
    expect(canViewTeamBoard("consultant")).toBe(false);
  });

  it("只有会所负责人拿到多于一档的范围选项", () => {
    const ownerOptions = scopeOptions("site_owner", "S-01");
    expect(ownerOptions.length).toBeGreaterThan(1);
    expect(ownerOptions.map((option) => option.kind)).toContain("site");
    expect(shouldRenderScopeSwitch("site_owner")).toBe(true);
    expect(shouldRenderScopeSwitch("supervisor")).toBe(false);
    expect(shouldRenderScopeSwitch("consultant")).toBe(false);
    expect(scopeOptions("consultant", "S-01")).toEqual([]);
  });
});

describe("AC1 顾问访问显示 403 页", () => {
  it("以 consultant 渲染时出现 board-403，且没有成员表", () => {
    render(<SalesTeamBoard role="consultant" supervisorId="S-01" />);
    expect(screen.getByTestId("board-403")).toBeInTheDocument();
    expect(screen.queryByTestId("member-table")).toBeNull();
    expect(screen.queryByTestId("sales-team-board")).toBeNull();
  });

  it("403 页有标题「无权访问」与指定说明文案", () => {
    render(<SalesTeamBoard role="consultant" supervisorId="S-01" />);
    expect(screen.getByTestId("board-403-title")).toHaveTextContent("无权访问");
    expect(screen.getByTestId("board-403-desc")).toHaveTextContent("该页面仅招商主管与会所负责人可访问");
    expect(screen.getByTestId("board-403-code")).toHaveTextContent("403");
  });

  it("403 页不留任何团队数据入口：清单、漏斗、转化都不渲染", () => {
    render(<SalesTeamBoard role="consultant" supervisorId="S-01" />);
    expect(screen.queryByTestId("overdue-table")).toBeNull();
    expect(screen.queryByTestId("funnel-chart")).toBeNull();
    expect(screen.queryByTestId("conversion-list")).toBeNull();
    expect(screen.queryByTestId("scope-switch")).toBeNull();
  });

  it("是渲染 403 页而不是重定向：路由数据属性仍是 /sales/team", () => {
    render(<SalesTeamBoard role="consultant" supervisorId="S-01" />);
    expect(screen.getByTestId("board-403").getAttribute("data-route")).toBe("/sales/team");
    expect(screen.getByTestId("board-403").getAttribute("data-reason")).toBe("role-consultant");
  });
});
