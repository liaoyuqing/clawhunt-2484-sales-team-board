import { describe, expect, it } from "vitest";
import { formatCents, formatCentsWan, nextSortState, sortAdvisors } from "../src/lib/sort";
import type { SortState } from "../src/lib/sort";
import { ADVISORS } from "../src/mocks/advisors";
import type { Advisor } from "../src/types/board";

const asc = (key: SortState["key"]): SortState => ({ key, direction: "asc" });
const desc = (key: SortState["key"]): SortState => ({ key, direction: "desc" });

describe("lib/sort.ts 三态排序", () => {
  it("同一列三次点击走 降序 → 升序 → 无序", () => {
    let state: SortState = { key: null, direction: "none" };
    state = nextSortState(state, "overdueCount");
    expect(state).toEqual({ key: "overdueCount", direction: "desc" });
    state = nextSortState(state, "overdueCount");
    expect(state).toEqual({ key: "overdueCount", direction: "asc" });
    state = nextSortState(state, "overdueCount");
    expect(state).toEqual({ key: null, direction: "none" });
  });

  it("换一列时重置为降序", () => {
    let state: SortState = { key: "overdueCount", direction: "asc" };
    state = nextSortState(state, "visitsThisMonth");
    expect(state).toEqual({ key: "visitsThisMonth", direction: "desc" });
  });

  it("无序时原样返回且不改入参", () => {
    const rows = ADVISORS.slice();
    const result = sortAdvisors(rows, { key: null, direction: "none" });
    expect(result.map((row) => row.id)).toEqual(rows.map((row) => row.id));
    expect(result).not.toBe(rows);
  });
});

describe("lib/sort.ts 各列类型排序", () => {
  it("数值列按数值排序（不是字符串字典序）", () => {
    const rows = sortAdvisors(ADVISORS, desc("followUpsThisMonth"));
    const values = rows.map((row) => row.followUpsThisMonth);
    expect(values).toEqual([...values].sort((left, right) => right - left));
    expect(values[0]).toBe(31);
  });

  it("金额列按分数值排序", () => {
    const rows = sortAdvisors(ADVISORS, desc("signedAmountCents"));
    const values = rows.map((row) => row.signedAmountCents);
    expect(values[0]).toBe(2410000);
    expect(values[values.length - 1]).toBe(0);
    expect(values).toEqual([...values].sort((left, right) => right - left));
  });

  it("字符串列按中文排序规则", () => {
    const rows = sortAdvisors(ADVISORS, asc("name"));
    expect(rows.length).toBe(8);
    const names = rows.map((row) => row.name);
    expect(names).toEqual([...names].sort((left, right) => left.localeCompare(right, "zh-Hans-CN")));
  });

  it("含 null 的列：null 恒排末尾（升序与降序都一样）", () => {
    const withNull: Advisor[] = [
      { ...ADVISORS[0], reclaimSoonCount: null as unknown as number },
      { ...ADVISORS[1], reclaimSoonCount: 3 },
      { ...ADVISORS[2], reclaimSoonCount: 0 },
    ];
    const ascending = sortAdvisors(withNull, asc("reclaimSoonCount"));
    expect(ascending[ascending.length - 1].id).toBe("A-01");
    const descending = sortAdvisors(withNull, desc("reclaimSoonCount"));
    expect(descending[descending.length - 1].id).toBe("A-01");
  });

  it("排序不改入参数组顺序", () => {
    const rows = ADVISORS.slice();
    const snapshot = rows.map((row) => row.id);
    sortAdvisors(rows, desc("overdueCount"));
    expect(rows.map((row) => row.id)).toEqual(snapshot);
  });
});

describe("金额格式化（首年金额口径）", () => {
  it("1234500 分 → 12,345 元", () => {
    expect(formatCents(1234500)).toBe("12,345");
  });

  it("0 分 → 0 元", () => {
    expect(formatCents(0)).toBe("0");
  });

  it("万为单位保留两位：1234500 分 → 1.23 万", () => {
    expect(formatCentsWan(1234500)).toBe("1.23 万");
    expect(formatCentsWan(2410000)).toBe("2.41 万");
  });
});
