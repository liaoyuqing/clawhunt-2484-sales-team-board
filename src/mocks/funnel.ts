import type { ConversionStep, StackRowInput } from "../types/board";
import { ADVISORS } from "./advisors";

/**
 * 各顾问在五个阶段上的线索数（虚构）。
 * 每行五段，段数固定等于阶段数 5；行序与 ADVISORS 一致。
 */
const STAGE_COUNTS: Record<string, number[]> = {
  "A-01": [12, 10, 8, 7, 5],
  "A-02": [14, 12, 9, 7, 5],
  "A-03": [6, 4, 3, 3, 2],
  "A-04": [9, 8, 7, 5, 4],
  "A-05": [11, 9, 8, 6, 5],
  "A-06": [13, 11, 8, 7, 5],
  "A-07": [7, 6, 5, 4, 3],
  "A-08": [6, 5, 4, 3, 3],
};

/** 一名顾问的堆叠条输入，段数恒为 5。 */
export function funnelRowOf(advisorId: string, advisorName: string): StackRowInput {
  const counts = STAGE_COUNTS[advisorId] ?? [0, 0, 0, 0, 0];
  return {
    advisorId,
    advisorName,
    stages: [
      { stage: "new", count: counts[0] },
      { stage: "contacted", count: counts[1] },
      { stage: "visited", count: counts[2] },
      { stage: "negotiating", count: counts[3] },
      { stage: "signed", count: counts[4] },
    ],
  };
}

/** 全会所 8 名顾问的堆叠条输入。 */
export const FUNNEL_ROWS: StackRowInput[] = ADVISORS.map((advisor) => funnelRowOf(advisor.id, advisor.name));

/** 转化概览：四段转化 + 各自平均停留天数（虚构，来自于漏斗统计接口的 mock）。 */
export const CONVERSION_STEPS: ConversionStep[] = [
  { from: "new", to: "contacted", rate: 78.6, avgStayDays: 2.4 },
  { from: "contacted", to: "visited", rate: 62.1, avgStayDays: 5.8 },
  { from: "visited", to: "negotiating", rate: 44.3, avgStayDays: 9.2 },
  { from: "negotiating", to: "signed", rate: 27.5, avgStayDays: 16.7 },
];

/** 默认时间范围：近 90 天。 */
export const DEFAULT_RANGE_DAYS = 90;
