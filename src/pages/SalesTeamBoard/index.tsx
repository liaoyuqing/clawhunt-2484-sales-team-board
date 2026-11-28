import { useCallback, useEffect, useMemo, useState } from "react";
import type { DashboardPayload, Role, ScopeKind, ScopeOption } from "../../types/board";
import { canViewTeamBoard } from "../../lib/perm";
import { fetchDashboard } from "../../services/api";
import { CURRENT_SUPERVISOR_ID, readRoleFromSearch } from "../../mocks/perm";
import { Forbidden403 } from "./Forbidden403";
import { ScopeSwitch } from "./ScopeSwitch";
import { MemberTable } from "./MemberTable";
import { FunnelChart } from "./FunnelChart";
import { ConversionPanel } from "./ConversionPanel";
import { OverdueList } from "./OverdueList";

export const SALES_TEAM_ROUTE = "/sales/team";

interface SalesTeamBoardProps {
  /** 当前登录角色，默认由入口注入；测试里直接传入。 */
  role?: Role;
  /** 当前登录主管 id，仅 team 范围用。 */
  supervisorId?: string;
}

/**
 * 主管团队看板 /sales/team。
 * 准入：招商主管与会所负责人；顾问进来渲染 403 页（不是重定向、也不是空表）。
 * 数据：GET /api/sales/dashboard?scope=team|site（本单走 src/services/api.ts 的 mock）。
 */
export function SalesTeamBoard({ role, supervisorId }: SalesTeamBoardProps) {
  const effectiveRole: Role = role ?? readRoleFromSearch(typeof window === "undefined" ? "" : window.location.search);
  const ownSupervisorId = supervisorId ?? CURRENT_SUPERVISOR_ID;
  const allowed = canViewTeamBoard(effectiveRole);

  const [scope, setScope] = useState<ScopeKind>("team");
  const [scopeValue, setScopeValue] = useState<string>("team-sup-a");
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");

  const load = useCallback(
    async (nextScope: ScopeKind, nextSupervisorId: string) => {
      setLoading(true);
      setErrorText("");
      try {
        const data = await fetchDashboard({ scope: nextScope, supervisorId: nextSupervisorId });
        setPayload(data);
      } catch (error) {
        setErrorText(error instanceof Error ? error.message : "看板数据加载失败");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!allowed) {
      return;
    }
    void load(scope, scope === "site" ? "" : ownSupervisorId);
  }, [allowed, load, ownSupervisorId, scope]);

  const handleScopeChange = (option: ScopeOption) => {
    setScopeValue(option.value);
    setScope(option.kind);
    if (option.kind === "team") {
      void load("team", option.supervisorId);
    } else {
      void load("site", "");
    }
  };

  const advisors = useMemo(() => payload?.advisors ?? [], [payload]);
  const funnelRows = useMemo(() => payload?.funnel ?? [], [payload]);
  const overdueItems = useMemo(() => payload?.overdueItems ?? [], [payload]);
  const conversion = useMemo(() => payload?.conversion ?? [], [payload]);

  if (!allowed) {
    return <Forbidden403 />;
  }

  return (
    <main
      className="board"
      data-testid="sales-team-board"
      data-route={SALES_TEAM_ROUTE}
      data-role={effectiveRole}
      data-scope={scope}
      data-scope-value={scopeValue}
    >
      <header className="board-head">
        <div>
          <h1 className="board-title">主管团队看板</h1>
          <p className="board-subtitle">
            成员负荷、按成员漏斗与转化概览、超时与即将回收清单；签约额为首年金额口径
          </p>
        </div>
        <ScopeSwitch role={effectiveRole} value={scopeValue} onChange={handleScopeChange} />
      </header>

      {errorText ? (
        <p className="board-error" role="alert" data-testid="board-error">
          {errorText}
        </p>
      ) : null}

      <div data-testid="board-loading" data-loading={loading ? "true" : "false"} hidden={!loading}>
        加载中…
      </div>

      <MemberTable advisors={advisors} />

      <div className="board-grid">
        <FunnelChart rows={funnelRows} />
        <ConversionPanel steps={conversion} rangeDays={payload?.rangeDays ?? 90} />
      </div>

      <OverdueList items={overdueItems} advisors={advisors} />
    </main>
  );
}
