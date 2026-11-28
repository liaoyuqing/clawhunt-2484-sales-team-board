import { useState } from "react";
import type { Advisor } from "../../types/board";
import { formatCents, nextSortState, sortAdvisors } from "../../lib/sort";
import type { SortKey, SortState } from "../../lib/sort";

interface MemberTableProps {
  advisors: Advisor[];
}

interface ColumnDef {
  key: SortKey;
  title: string;
  /** 数值列右对齐并按数值排序，文本列左对齐 */
  numeric: boolean;
  testId: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "name", title: "顾问", numeric: false, testId: "col-name" },
  { key: "holdingLeads", title: "持有线索数 / 上限", numeric: true, testId: "col-holding" },
  { key: "followUpsThisMonth", title: "本月有效跟进", numeric: true, testId: "col-followup" },
  { key: "visitsThisMonth", title: "本月到访", numeric: true, testId: "col-visit" },
  { key: "overdueCount", title: "阶段超时数", numeric: true, testId: "col-overdue" },
  { key: "reclaimSoonCount", title: "即将回收数", numeric: true, testId: "col-reclaim" },
  { key: "signedAmountCents", title: "本月签约额（首年金额，元）", numeric: true, testId: "col-amount" },
];

const INITIAL_SORT: SortState = { key: null, direction: "none" };

/** 成员表：七列，任一列可点表头排序（降序 → 升序 → 无序三态）；阶段超时数 > 0 的单元格标红。 */
export function MemberTable({ advisors }: MemberTableProps) {
  const [sort, setSort] = useState<SortState>(INITIAL_SORT);
  const rows = sortAdvisors(advisors, sort);

  const handleSort = (key: SortKey) => {
    setSort((current) => nextSortState(current, key));
  };

  return (
    <section className="board-card" data-testid="member-table-card">
      <header className="board-card-head">
        <h2 className="board-card-title">成员负荷</h2>
        <p className="board-card-sub">点任一列表头切换 降序 / 升序 / 无序；阶段超时数大于 0 的单元格标红</p>
      </header>
      <table className="board-table" data-testid="member-table" data-row-count={rows.length} data-sort-key={sort.key ?? "none"} data-sort-direction={sort.direction}>
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const active = sort.key === column.key;
              const ariaSort = active ? (sort.direction === "asc" ? "ascending" : "descending") : "none";
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={column.numeric ? "is-numeric" : "is-text"}
                  data-testid={column.testId}
                  data-sort-key={column.key}
                  aria-sort={ariaSort}
                >
                  <button type="button" className="board-th-btn" data-testid={"sort-" + column.key} onClick={() => { handleSort(column.key); }}>
                    {column.title}
                    <span className="board-sort-mark" aria-hidden="true">
                      {active && sort.direction === "desc" ? "▼" : active && sort.direction === "asc" ? "▲" : "↕"}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((advisor) => {
            const overdue = advisor.overdueCount > 0;
            return (
              <tr key={advisor.id} data-testid={"member-row-" + advisor.id} data-advisor-id={advisor.id} data-overdue={overdue ? "true" : "false"}>
                <td className="is-text" data-testid={"cell-name-" + advisor.id} data-advisor-name={advisor.name}>
                  <span data-testid={"name-text-" + advisor.id}>{advisor.name}</span>
                  <span className="board-team-tag">{advisor.teamName}</span>
                </td>
                <td className="is-numeric" data-testid={"cell-holding-" + advisor.id}>
                  {advisor.holdingLeads} / {advisor.holdingLimit}
                </td>
                <td className="is-numeric" data-testid={"cell-followup-" + advisor.id}>
                  {advisor.followUpsThisMonth}
                </td>
                <td className="is-numeric" data-testid={"cell-visit-" + advisor.id}>
                  {advisor.visitsThisMonth}
                </td>
                <td
                  className={overdue ? "is-numeric overdue-cell" : "is-numeric"}
                  data-testid={"cell-overdue-" + advisor.id}
                  data-overdue-count={advisor.overdueCount}
                  data-overdue={overdue ? "true" : "false"}
                >
                  {advisor.overdueCount}
                </td>
                <td className="is-numeric" data-testid={"cell-reclaim-" + advisor.id}>
                  {advisor.reclaimSoonCount}
                </td>
                <td className="is-numeric" data-testid={"cell-amount-" + advisor.id} data-cents={advisor.signedAmountCents}>
                  {formatCents(advisor.signedAmountCents)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
