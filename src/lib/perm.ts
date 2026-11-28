import type { Role, ScopeOption } from "../types/board";

/** 会所负责人可选的主管团队（虚构）。 */
export const SUPERVISOR_TEAMS: ScopeOption[] = [
  { value: "team-sup-a", label: "主管 A 团队", kind: "team", supervisorId: "S-01" },
  { value: "team-sup-b", label: "主管 B 团队", kind: "team", supervisorId: "S-02" },
  { value: "site-all", label: "全会所", kind: "site", supervisorId: "" },
];

/**
 * 团队看板的准入判定：只有招商主管与会所负责人能看。
 * 顾问一律判 false，页面据此渲染 403 页（不是重定向、也不是空表）。
 */
export function canViewTeamBoard(role: Role): boolean {
  return role === "supervisor" || role === "site_owner";
}

/**
 * 顶部范围切换的可选项。
 * 会所负责人可在「某个主管团队」与「全会所」之间切；招商主管固定在自身团队，
 * 顾问连页面都进不来，三档都返回空数组表示不显示切换控件。
 */
export function scopeOptions(role: Role, ownSupervisorId: string): ScopeOption[] {
  if (role === "site_owner") {
    return SUPERVISOR_TEAMS;
  }
  if (role === "supervisor") {
    const own = SUPERVISOR_TEAMS.find((option) => option.supervisorId === ownSupervisorId);
    return own ? [{ ...own, label: own.label }] : [];
  }
  return [];
}

/** 范围选项是否多于一档，只有多于一档才渲染切换控件。 */
export function shouldRenderScopeSwitch(role: Role): boolean {
  return role === "site_owner" && scopeOptions(role, "").length > 1;
}
