import type { Role } from "../types/board";

/** 演示用当前登录角色，由页面入口读环境变量，默认 site_owner 便于看到完整看板。 */
export const CURRENT_ROLE: Role = "site_owner";

/** 演示用当前登录的主管 id，仅 site_owner / supervisor 生效。 */
export const CURRENT_SUPERVISOR_ID = "S-01";

/**
 * 从 URL 查询参数读取演示角色：?role=consultant 用于手工复现 403 页。
 * 只接受三个合法取值，其余一律回落到默认角色，非法值不会提权。
 */
export function readRoleFromSearch(search: string): Role {
  const value = new URLSearchParams(search).get("role");
  if (value === "consultant" || value === "supervisor" || value === "site_owner") {
    return value;
  }
  return CURRENT_ROLE;
}
