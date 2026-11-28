import type { Advisor } from "../types/board";

/** 排序列键，与成员表的列一一对应。 */
export type SortKey =
  | "name"
  | "holdingLeads"
  | "followUpsThisMonth"
  | "visitsThisMonth"
  | "overdueCount"
  | "reclaimSoonCount"
  | "signedAmountCents";

/** 排序方向：升序 / 降序 / 无排序（保持数据原始顺序）。 */
export type SortDirection = "asc" | "desc" | "none";

export interface SortState {
  key: SortKey | null;
  direction: SortDirection;
}

/** 点击同一列表头时的三相切换：无排序 → 降序 → 升序 → 无排序。 */
export function nextSortState(current: SortState, key: SortKey): SortState {
  if (current.key !== key) {
    return { key, direction: "desc" };
  }
  if (current.direction === "desc") {
    return { key, direction: "asc" };
  }
  if (current.direction === "asc") {
    return { key: null, direction: "none" };
  }
  return { key, direction: "desc" };
}

/** 数值列按数值比、金额列按分比、文本列按中文排序规则比。空值由 sortAdvisors 单独处理。 */
function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "zh-Hans-CN");
}

/** 空值判定：null 与 undefined 都算空。 */
function isMissing(value: unknown): boolean {
  return value === null || value === undefined;
}

/**
 * 对成员表排序。返回新数组，不改入参。
 * direction 为 none 时原样返回；同值保持稳定的原始次序（Array.prototype.sort 在 V8 已稳定）。
 */
export function sortAdvisors(rows: Advisor[], state: SortState): Advisor[] {
  if (!state.key || state.direction === "none") {
    return rows.slice();
  }
  const key = state.key;
  const factor = state.direction === "asc" ? 1 : -1;
  return rows.slice().sort((left, right) => {
    const leftValue = left[key];
    const rightValue = right[key];
    // 空值恒排末尾：不受升/降影响，所以先于方向系数判定
    if (isMissing(leftValue) && isMissing(rightValue)) return 0;
    if (isMissing(leftValue)) return 1;
    if (isMissing(rightValue)) return -1;
    return compareValues(leftValue, rightValue) * factor;
  });
}

/** 金额（分）转展示文本：1234500 → "12,345"，四舍五入到整元并加千分位。 */
export function formatCents(cents: number): string {
  const yuan = Math.round(cents / 100);
  return yuan.toLocaleString("en-US");
}

/** 金额（分）转以万为单位的展示文本，保留两位小数：1234500 → "1.23 万"。 */
export function formatCentsWan(cents: number): string {
  const wan = cents / 100 / 10000;
  return wan.toFixed(2) + " 万";
}
