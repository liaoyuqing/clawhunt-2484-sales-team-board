import type { Advisor } from "../types/board";

/**
 * 虚构的顾问与负荷数据。姓名、企业名全部虚构，不含任何真实个人信息或企业信息。
 * 团队归属：A-01～A-04 属主管 A 团队（S-01），A-05～A-08 属主管 B 团队（S-02）。
 * overdueCount：A-01 / A-02 / A-05 / A-06 大于 0，A-03 与 A-08 为 0（反向断言用）。
 */
export const ADVISORS: Advisor[] = [
  {
    id: "A-01",
    name: "张伟",
    teamId: "team-sup-a",
    teamName: "主管 A 团队",
    holdingLeads: 42,
    holdingLimit: 50,
    followUpsThisMonth: 31,
    visitsThisMonth: 9,
    overdueCount: 3,
    reclaimSoonCount: 2,
    signedAmountCents: 1234500,
  },
  {
    id: "A-02",
    name: "李娜",
    teamId: "team-sup-a",
    teamName: "主管 A 团队",
    holdingLeads: 47,
    holdingLimit: 50,
    followUpsThisMonth: 26,
    visitsThisMonth: 7,
    overdueCount: 5,
    reclaimSoonCount: 1,
    signedAmountCents: 860000,
  },
  {
    id: "A-03",
    name: "王强",
    teamId: "team-sup-a",
    teamName: "主管 A 团队",
    holdingLeads: 18,
    holdingLimit: 40,
    followUpsThisMonth: 12,
    visitsThisMonth: 3,
    overdueCount: 0,
    reclaimSoonCount: 0,
    signedAmountCents: 0,
  },
  {
    id: "A-04",
    name: "陈静",
    teamId: "team-sup-a",
    teamName: "主管 A 团队",
    holdingLeads: 33,
    holdingLimit: 45,
    followUpsThisMonth: 22,
    visitsThisMonth: 6,
    overdueCount: 1,
    reclaimSoonCount: 1,
    signedAmountCents: 2410000,
  },
  {
    id: "A-05",
    name: "刘洋",
    teamId: "team-sup-b",
    teamName: "主管 B 团队",
    holdingLeads: 39,
    holdingLimit: 50,
    followUpsThisMonth: 28,
    visitsThisMonth: 8,
    overdueCount: 2,
    reclaimSoonCount: 2,
    signedAmountCents: 1750000,
  },
  {
    id: "A-06",
    name: "赵敏",
    teamId: "team-sup-b",
    teamName: "主管 B 团队",
    holdingLeads: 44,
    holdingLimit: 50,
    followUpsThisMonth: 19,
    visitsThisMonth: 4,
    overdueCount: 4,
    reclaimSoonCount: 0,
    signedAmountCents: 520000,
  },
  {
    id: "A-07",
    name: "孙磊",
    teamId: "team-sup-b",
    teamName: "主管 B 团队",
    holdingLeads: 25,
    holdingLimit: 40,
    followUpsThisMonth: 15,
    visitsThisMonth: 5,
    overdueCount: 1,
    reclaimSoonCount: 1,
    signedAmountCents: 990000,
  },
  {
    id: "A-08",
    name: "周婷",
    teamId: "team-sup-b",
    teamName: "主管 B 团队",
    holdingLeads: 21,
    holdingLimit: 40,
    followUpsThisMonth: 17,
    visitsThisMonth: 2,
    overdueCount: 0,
    reclaimSoonCount: 0,
    signedAmountCents: 380000,
  },
];

/** 按团队过滤顾问，转派下拉只列同团队的人靠它。 */
export function advisorsOfTeam(teamId: string): Advisor[] {
  return ADVISORS.filter((advisor) => advisor.teamId === teamId);
}

/** 按 id 找顾问。 */
export function findAdvisor(id: string): Advisor | undefined {
  return ADVISORS.find((advisor) => advisor.id === id);
}
