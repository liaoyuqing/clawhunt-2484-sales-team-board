import { buildStackRows, STAGE_COUNT } from "../../lib/chart";
import type { StackRowInput } from "../../types/board";
import { STAGE_COLOR, STAGE_LABEL, STAGE_ORDER } from "../../types/board";

interface FunnelChartProps {
  rows: StackRowInput[];
  /** 单根堆叠条的像素高度 */
  barHeight?: number;
}

const DEFAULT_BAR_HEIGHT = 120;

/**
 * 按成员拆分的漏斗堆叠条形图：每名顾问一行，一行内按五个阶段分段着色。
 * 分段数恒等于阶段数（STAGE_COUNT），每段高度由 lib/chart.ts 的 buildStackRow 计算。
 */
export function FunnelChart({ rows, barHeight = DEFAULT_BAR_HEIGHT }: FunnelChartProps) {
  const stackRows = buildStackRows(rows, barHeight);
  return (
    <section className="board-card" data-testid="funnel-card">
      <header className="board-card-head">
        <h2 className="board-card-title">按成员拆分的漏斗</h2>
        <p className="board-card-sub">
          每名顾问一行，按 {STAGE_COUNT} 个阶段分段着色；段高与线索数成正比
        </p>
      </header>
      <div className="board-legend" data-testid="funnel-legend" data-stage-count={STAGE_COUNT}>
        {STAGE_ORDER.map((stage) => (
          <span key={stage} className="board-legend-item" data-testid={"legend-" + stage}>
            <i className="board-legend-dot" style={{ background: STAGE_COLOR[stage] }} />
            {STAGE_LABEL[stage]}
          </span>
        ))}
      </div>
      <div
        className="board-funnel"
        data-testid="funnel-chart"
        data-advisor-count={stackRows.length}
        data-stage-count={STAGE_COUNT}
      >
        {stackRows.map((row) => (
          <div
            key={row.advisorId}
            className="board-funnel-row"
            data-testid={"funnel-row-" + row.advisorId}
            data-advisor-id={row.advisorId}
            data-advisor-name={row.advisorName}
            data-segment-count={row.segments.length}
            data-total={row.total}
            data-height-sum={row.heightSum}
          >
            <span className="board-funnel-name" data-testid={"funnel-name-" + row.advisorId}>
              {row.advisorName}
            </span>
            <div
              className="board-funnel-bar"
              style={{ height: barHeight }}
              data-testid={"funnel-bar-" + row.advisorId}
            >
              {row.segments.map((segment) => (
                <div
                  key={segment.stage}
                  className="board-funnel-seg"
                  data-testid={"seg-" + row.advisorId + "-" + segment.stage}
                  data-stage={segment.stage}
                  data-count={segment.count}
                  data-height={segment.height}
                  data-color={segment.color}
                  title={segment.label + " " + segment.count + " 条"}
                  style={{ height: segment.height, background: segment.color }}
                >
                  {segment.count > 0 ? <span className="board-funnel-seg-label">{segment.count}</span> : null}
                </div>
              ))}
            </div>
            <span className="board-funnel-total" data-testid={"funnel-total-" + row.advisorId}>
              共 {row.total} 条
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
