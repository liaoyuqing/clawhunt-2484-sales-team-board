import type { Role, ScopeOption } from "../../types/board";
import { scopeOptions } from "../../lib/perm";

interface ScopeSwitchProps {
  role: Role;
  value: string;
  onChange: (option: ScopeOption) => void;
}

/**
 * 顶部范围切换：会所负责人可在「某主管团队」与「全会所」之间切；
 * 招商主管只有自身团队一档，不渲染该控件；顾问连页面都进不来。
 */
export function ScopeSwitch({ role, value, onChange }: ScopeSwitchProps) {
  const options = scopeOptions(role, "S-01");
  if (role !== "site_owner" || options.length <= 1) {
    return null;
  }
  return (
    <nav className="board-scope" data-testid="scope-switch" data-role={role} aria-label="成员范围切换">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className={active ? "board-scope-btn is-active" : "board-scope-btn"}
            data-testid={"scope-option-" + option.value}
            data-kind={option.kind}
            data-supervisor-id={option.supervisorId}
            aria-pressed={active}
            onClick={() => {
              onChange(option);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </nav>
  );
}
