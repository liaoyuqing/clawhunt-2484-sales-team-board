import type { Advisor, DashboardPayload, OverdueItem, ScopeKind } from "../types/board";
import { ADVISORS } from "../mocks/advisors";
import { CONVERSION_STEPS, DEFAULT_RANGE_DAYS, FUNNEL_ROWS } from "../mocks/funnel";
import { OVERDUE_ITEMS } from "../mocks/overdue";

/** 三个后端调用：看板聚合、漏斗统计、线索转派。接口未就绪，默认走 mock。 */
export const API_BASE = "/api";

const USE_MOCK = true;

export interface DashboardQuery {
  scope: ScopeKind;
  supervisorId: string;
  rangeDays?: number;
}

/** 转派请求体：线索 id + 目标顾问 id。 */
export interface TransferRequest {
  leadId: string;
  toAdvisorId: string;
}

/** 转派响应：被转派的线索、新负责人。 */
export interface TransferResponse {
  leadId: string;
  toAdvisor: { id: string; name: string };
}

/** 模拟服务端往返，让「就地更新 + 失败回滚」在测试里可被真实等待到。 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 供测试改写：把下一次转派变成失败（默认 null 表示成功）。 */
export let transferFailureMode: null | "network" = null;

/** 测试用：设置下一次转派是否失败。 */
export function setTransferFailureMode(mode: null | "network"): void {
  transferFailureMode = mode;
}

function advisorsForScope(scope: ScopeKind, supervisorId: string): Advisor[] {
  if (scope === "site") {
    return ADVISORS;
  }
  const teamId = supervisorId === "S-02" ? "team-sup-b" : "team-sup-a";
  return ADVISORS.filter((advisor) => advisor.teamId === teamId);
}

function overdueForScope(items: OverdueItem[], advisors: Advisor[]): OverdueItem[] {
  const allowed = new Set(advisors.map((advisor) => advisor.id));
  return items.filter((item) => allowed.has(item.advisorId));
}

function buildMockPayload(query: DashboardQuery): DashboardPayload {
  const advisors = advisorsForScope(query.scope, query.supervisorId);
  const ids = new Set(advisors.map((advisor) => advisor.id));
  return {
    scope: query.scope,
    supervisorId: query.supervisorId,
    advisors,
    overdueItems: overdueForScope(OVERDUE_ITEMS, advisors),
    funnel: FUNNEL_ROWS.filter((row) => ids.has(row.advisorId)),
    conversion: CONVERSION_STEPS,
    rangeDays: query.rangeDays ?? DEFAULT_RANGE_DAYS,
  };
}

/**
 * GET /api/sales/dashboard?scope=team|site&supervisorId=..
 * 接口未就绪时返回 mock 数据；接真实接口时把 USE_MOCK 置 false 即可，
 * 组件层只依赖这个函数的返回结构，不需要改。
 */
export async function fetchDashboard(query: DashboardQuery): Promise<DashboardPayload> {
  if (USE_MOCK) {
    await delay(0);
    return buildMockPayload(query);
  }
  const params = new URLSearchParams({
    scope: query.scope,
    supervisorId: query.supervisorId,
    rangeDays: String(query.rangeDays ?? DEFAULT_RANGE_DAYS),
  });
  const response = await fetch(API_BASE + "/sales/dashboard?" + params.toString());
  if (!response.ok) {
    throw new Error("dashboard request failed: " + response.status);
  }
  return (await response.json()) as DashboardPayload;
}

/**
 * POST /api/transfer —— 把一条线索转派给团队内另一名顾问。
 * mock 模式下校验目标顾问必须与线索当前负责人同团队，否则抛错（防止越团队转派）。
 */
export async function transferLead(request: TransferRequest): Promise<TransferResponse> {
  if (USE_MOCK) {
    await delay(0);
    if (transferFailureMode === "network") {
      throw new Error("转派失败：网络异常，请重试");
    }
    const target = ADVISORS.find((advisor) => advisor.id === request.toAdvisorId);
    const current = OVERDUE_ITEMS.find((item) => item.leadId === request.leadId);
    if (!target || !current) {
      throw new Error("转派失败：线索或顾问不存在");
    }
    if (target.teamId !== (ADVISORS.find((advisor) => advisor.id === current.advisorId)?.teamId ?? "")) {
      throw new Error("转派失败：只能转派给同一团队的顾问");
    }
    return { leadId: request.leadId, toAdvisor: { id: target.id, name: target.name } };
  }
  const response = await fetch(API_BASE + "/transfer", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    throw new Error("transfer request failed: " + response.status);
  }
  return (await response.json()) as TransferResponse;
}
