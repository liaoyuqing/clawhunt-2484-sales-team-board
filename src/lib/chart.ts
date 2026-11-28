import { STAGE_COLOR, STAGE_LABEL, STAGE_ORDER } from "../types/board";
import type { StageKey, StackRowInput } from "../types/board";

/** 堆叠条里的一段：阶段、数值、按比例算出的像素高度、配色与占比。 */
export interface StackSegment {
  stage: StageKey;
  label: string;
  count: number;
  height: number;
  ratio: number;
  color: string;
}

/** 堆叠条里的一行：一名顾问，五个阶段分段。 */
export interface StackRow {
  advisorId: string;
  advisorName: string;
  total: number;
  segments: StackSegment[];
  /** 分段高度之和，用于几何自洽断言 */
  heightSum: number;
}

/** 阶段总数：五段。分段数必须等于它，图表与测试都以这个常量为准。 */
export const STAGE_COUNT = STAGE_ORDER.length;

/**
 * 把一名顾问的五个阶段线索数换算成一根堆叠条的几何。
 * 每段高度 = 该段线索数 / 线索总数 * 总高度，取两位小数；最后一笔用减法补齐，
 * 保证 heightSum 严格等于传入的 totalHeight（不因累计舍入而漂移）。
 */
export function buildStackRow(input: StackRowInput, totalHeight: number): StackRow {
  const byStage = new Map<StageKey, number>();
  for (const item of input.stages) {
    byStage.set(item.stage, item.count);
  }
  const counts = STAGE_ORDER.map((stage) => byStage.get(stage) ?? 0);
  const total = counts.reduce((sum, value) => sum + value, 0);
  const segments: StackSegment[] = [];
  let usedHeight = 0;
  STAGE_ORDER.forEach((stage, index) => {
    const count = counts[index];
    const isLast = index === STAGE_ORDER.length - 1;
    // 线索总数为 0 时不分配任何高度，避免末段把整根条吃满
    const height =
      total === 0
        ? 0
        : isLast
          ? Math.max(0, Math.round((totalHeight - usedHeight) * 100) / 100)
          : Math.round(((count / total) * totalHeight) * 100) / 100;
    usedHeight += height;
    segments.push({
      stage,
      label: STAGE_LABEL[stage],
      count,
      height,
      ratio: total === 0 ? 0 : Math.round((count / total) * 10000) / 10000,
      color: STAGE_COLOR[stage],
    });
  });
  return {
    advisorId: input.advisorId,
    advisorName: input.advisorName,
    total,
    segments,
    heightSum: Math.round(usedHeight * 100) / 100,
  };
}

/** 批量构建：每名顾问一行，行序与入参一致。 */
export function buildStackRows(inputs: StackRowInput[], totalHeight: number): StackRow[] {
  return inputs.map((input) => buildStackRow(input, totalHeight));
}

/** 一行里的分段数，测试断言它恒等于 STAGE_COUNT。 */
export function segmentCountOf(row: StackRow): number {
  return row.segments.length;
}
