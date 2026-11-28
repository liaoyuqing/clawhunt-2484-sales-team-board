import { useState } from "react";
import type { Advisor, OverdueItem } from "../types/board";

interface TransferDialogProps {
  item: OverdueItem;
  /** 可选顾问：只传入同一团队的成员，禁止跨团队转派 */
  candidates: Advisor[];
  submitting: boolean;
  errorText: string;
  onCancel: () => void;
  onConfirm: (toAdvisorId: string) => void;
}

/**
 * 转派弹窗：下拉只列同一团队的顾问，确认后由调用方发起 POST /api/transfer。
 * 用原生 dialog 语义（role=dialog + aria-modal），不依赖额外弹窗库。
 */
export function TransferDialog({ item, candidates, submitting, errorText, onCancel, onConfirm }: TransferDialogProps) {
  const firstCandidate = candidates.find((advisor) => advisor.id !== item.advisorId) ?? candidates[0];
  const [selected, setSelected] = useState<string>(firstCandidate ? firstCandidate.id : "");

  return (
    <div className="board-dialog-mask" data-testid="transfer-mask">
      <div
        className="board-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transfer-title"
        data-testid="transfer-dialog"
        data-lead-id={item.leadId}
        data-current-advisor={item.advisorId}
      >
        <h3 className="board-dialog-title" id="transfer-title">
          转派线索
        </h3>
        <p className="board-dialog-line" data-testid="transfer-target-line">
          {item.companyName} · 当前负责人 {item.advisorName}
        </p>
        <label className="board-dialog-field">
          <span>转派给</span>
          <select
            className="board-select"
            data-testid="transfer-select"
            data-candidate-count={candidates.length}
            value={selected}
            onChange={(event) => {
              setSelected(event.target.value);
            }}
          >
            {candidates.map((advisor) => (
              <option key={advisor.id} value={advisor.id} data-testid={"transfer-option-" + advisor.id}>
                {advisor.name}（{advisor.teamName}）
              </option>
            ))}
          </select>
        </label>
        {errorText ? (
          <p className="board-dialog-error" role="alert" data-testid="transfer-error">
            {errorText}
          </p>
        ) : null}
        <div className="board-dialog-actions">
          <button type="button" className="board-btn" data-testid="transfer-cancel" onClick={onCancel} disabled={submitting}>
            取消
          </button>
          <button
            type="button"
            className="board-btn board-btn-primary"
            data-testid="transfer-confirm"
            disabled={submitting || !selected}
            onClick={() => {
              onConfirm(selected);
            }}
          >
            {submitting ? "转派中…" : "确认转派"}
          </button>
        </div>
      </div>
    </div>
  );
}
