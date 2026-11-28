import type { ConversionStep } from "../../types/board";
import { STAGE_LABEL } from "../../types/board";

interface ConversionPanelProps {
  steps: ConversionStep[];
  rangeDays: number;
}

/**
 * 转化概览：所选时间范围内各阶段之间的转化率与平均停留天数。
 * 数据来自漏斗统计接口（本单用 src/mocks/funnel.ts 的 mock）。
 */
export function ConversionPanel({ steps, rangeDays }: ConversionPanelProps) {
  return (
    <section className="board-card" data-testid="conversion-card">
      <header className="board-card-head">
        <h2 className="board-card-title">转化概览</h2>
        <p className="board-card-sub" data-testid="conversion-range">
          时间范围：近 {rangeDays} 天 · 数据来自漏斗统计接口
        </p>
      </header>
      <ul className="board-conv" data-testid="conversion-list" data-step-count={steps.length}>
        {steps.map((step) => (
          <li
            key={step.from + "-" + step.to}
            className="board-conv-item"
            data-testid={"conv-" + step.from + "-" + step.to}
            data-from={step.from}
            data-to={step.to}
            data-rate={step.rate}
            data-avg-stay={step.avgStayDays}
          >
            <div className="board-conv-head">
              <span className="board-conv-pair">
                {STAGE_LABEL[step.from]} → {STAGE_LABEL[step.to]}
              </span>
              <span className="board-conv-rate" data-testid={"conv-rate-" + step.from}>
                {step.rate.toFixed(1)}%
              </span>
            </div>
            <div className="board-conv-track">
              <div className="board-conv-fill" style={{ width: step.rate + "%" }} />
            </div>
            <span className="board-conv-stay" data-testid={"conv-stay-" + step.from}>
              平均停留 {step.avgStayDays.toFixed(1)} 天
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
