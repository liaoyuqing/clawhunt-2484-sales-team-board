import type { OverdueItem } from "../types/board";

/**
 * 超时与即将回收清单（虚构）。7 行：5 行阶段超时、2 行即将回收（daysToReclaim <= 3）。
 * 企业名全部虚构，刻意避开任何真实企业或客户名称。
 */
export const OVERDUE_ITEMS: OverdueItem[] = [
  {
    leadId: "L-1042",
    companyName: "青桁智能装备",
    advisorId: "A-01",
    advisorName: "张伟",
    stage: "negotiating",
    stayedDays: 21,
    daysToReclaim: 6,
    kind: "overdue",
  },
  {
    leadId: "L-1057",
    companyName: "澄合新材料",
    advisorId: "A-02",
    advisorName: "李娜",
    stage: "visited",
    stayedDays: 14,
    daysToReclaim: 4,
    kind: "overdue",
  },
  {
    leadId: "L-1063",
    companyName: "南屿生物科技",
    advisorId: "A-04",
    advisorName: "陈静",
    stage: "contacted",
    stayedDays: 11,
    daysToReclaim: 9,
    kind: "overdue",
  },
  {
    leadId: "L-1071",
    companyName: "朗柏工业设计",
    advisorId: "A-05",
    advisorName: "刘洋",
    stage: "negotiating",
    stayedDays: 18,
    daysToReclaim: 2,
    kind: "reclaim",
  },
  {
    leadId: "L-1088",
    companyName: "恒澈环保工程",
    advisorId: "A-06",
    advisorName: "赵敏",
    stage: "visited",
    stayedDays: 16,
    daysToReclaim: 3,
    kind: "reclaim",
  },
  {
    leadId: "L-1094",
    companyName: "柏川数字医疗",
    advisorId: "A-01",
    advisorName: "张伟",
    stage: "new",
    stayedDays: 9,
    daysToReclaim: 7,
    kind: "overdue",
  },
  {
    leadId: "L-1102",
    companyName: "渝岸精密模具",
    advisorId: "A-07",
    advisorName: "孙磊",
    stage: "contacted",
    stayedDays: 12,
    daysToReclaim: 5,
    kind: "overdue",
  },
];

/** 即将回收的判定阈值：距回收天数 <= 3 天。 */
export const RECLAIM_SOON_DAYS = 3;

/** 清单里属于「即将回收」的条目。 */
export function reclaimSoonItems(items: OverdueItem[]): OverdueItem[] {
  return items.filter((item) => item.daysToReclaim <= RECLAIM_SOON_DAYS);
}
