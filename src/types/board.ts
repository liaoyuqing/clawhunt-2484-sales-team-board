/** 角色三档：顾问 / 招商主管 / 会所负责人。 */
export type Role = "consultant" | "supervisor" | "site_owner";

/** 五个漏斗阶段，顺序即业务顺序，图表分段数与转化率都以它为准。 */
export const STAGE_ORDER = ["new", "contacted", "visited", "negotiating", "signed"] as const;
export type StageKey = (typeof STAGE_ORDER)[number];

/** 阶段中文名，页面上逐段显示。 */
export const STAGE_LABEL: Record<StageKey, string> = {
  new: "新线索",
  contacted: "已联系",
  visited: "已到访",
  negotiating: "洽谈中",
  signed: "已签约",
};

/** 阶段分段配色，五个阶段五种颜色。 */
export const STAGE_COLOR: Record<StageKey, string> = {
  new: "#0052d9",
  contacted: "#2ba471",
  visited: "#e37318",
  negotiating: "#8b5cf6",
  signed: "#d54941",
};

/** 一名顾问（业务员）的负荷与本月业绩。 */
export interface Advisor {
  id: string;
  name: string;
  teamId: string;
  teamName: string;
  /** 持有线索数 */
  holdingLeads: number;
  /** 持有上限 */
  holdingLimit: number;
  /** 本月有效跟进数 */
  followUpsThisMonth: number;
  /** 本月到访数 */
  visitsThisMonth: number;
  /** 阶段超时数，> 0 时表格单元格标红 */
  overdueCount: number;
  /** 即将回收数（距回收 <= 3 天） */
  reclaimSoonCount: number;
  /** 本月签约额，单位：分，首年金额口径 */
  signedAmountCents: number;
}

/** 漏斗堆叠条一行：某名顾问在五个阶段上的线索数。 */
export interface StackRowInput {
  advisorId: string;
  advisorName: string;
  stages: { stage: StageKey; count: number }[];
}

/** 超时与即将回收清单的一行。 */
export interface OverdueItem {
  leadId: string;
  companyName: string;
  advisorId: string;
  advisorName: string;
  stage: StageKey;
  /** 已停留天数 */
  stayedDays: number;
  /** 距回收天数，<= 0 表示已进入回收 */
  daysToReclaim: number;
  /** 超时（已停留天数超过该阶段时限）还是即将回收 */
  kind: "overdue" | "reclaim";
}

/** 转化概览的一行：阶段之间。 */
export interface ConversionStep {
  from: StageKey;
  to: StageKey;
  /** 转化率，0–100 */
  rate: number;
  /** 平均停留天数 */
  avgStayDays: number;
}

/** 看板范围：某主管团队 或 全会所。 */
export type ScopeKind = "team" | "site";

/** 看板整体数据。 */
export interface DashboardPayload {
  scope: ScopeKind;
  supervisorId: string;
  advisors: Advisor[];
  overdueItems: OverdueItem[];
  funnel: StackRowInput[];
  conversion: ConversionStep[];
  /** 时间范围天数，默认 90 */
  rangeDays: number;
}

/** 范围切换选项。 */
export interface ScopeOption {
  value: string;
  label: string;
  kind: ScopeKind;
  supervisorId: string;
}
