import { useState } from "react";
import type { Advisor, OverdueItem } from "../../types/board";
import { STAGE_LABEL } from "../../types/board";
import { TransferDialog } from "../../components/TransferDialog";
import { transferLead } from "../../services/api";

interface OverdueListProps {
  items: OverdueItem[];
  /** 看板当前范围下的全部顾问，用于按团队过滤转派候选 */
  advisors: Advisor[];
}

/** 转派后行上要展示的新负责人：id + 名字。 */
interface AdvisorRef {
  id: string;
  name: string;
}

/**
 * 「超时与即将回收」清单。
 * 转派成功后**只就地更新这一行**的负责人，不重新拉整张清单（也就不会丢排序与滚动位置）；
 * 请求失败时把负责人改回旧值，并在行上给出错误提示。
 */
export function OverdueList({ items, advisors }: OverdueListProps) {
  /** 就地更新后的负责人覆盖表：leadId -> 新负责人，未转派过的行不在表里。 */
  const [ownerOverride, setOwnerOverride] = useState<Record<string, AdvisorRef>>({});
  const [dialogLeadId, setDialogLeadId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [rowError, setRowError] = useState<Record<string, string>>({});

  const ownerOf = (item: OverdueItem): AdvisorRef => {
    const override = ownerOverride[item.leadId];
    return override ?? { id: item.advisorId, name: item.advisorName };
  };

  const dialogItem = items.find((item) => item.leadId === dialogLeadId) ?? null;

  /** 候选顾问：与线索当前负责人同一团队的成员，且排除本人。 */
  const candidatesOf = (item: OverdueItem): Advisor[] => {
    const current = advisors.find((advisor) => advisor.id === ownerOf(item).id);
    if (!current) {
      return [];
    }
    return advisors.filter((advisor) => advisor.teamId === current.teamId && advisor.id !== current.id);
  };

  const handleConfirm = async (toAdvisorId: string) => {
    if (!dialogItem) return;
    const leadId = dialogItem.leadId;
    const target = advisors.find((advisor) => advisor.id === toAdvisorId);
    if (!target) return;
    const previous = ownerOf(dialogItem);
    setSubmitting(true);
    setDialogError("");
    setRowError((current) => {
      const next = { ...current };
      delete next[leadId];
      return next;
    });
    try {
      const response = await transferLead({ leadId, toAdvisorId });
      setOwnerOverride((current) => ({
        ...current,
        [leadId]: { id: response.toAdvisor.id, name: response.toAdvisor.name },
      }));
      setDialogLeadId(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "转派失败，请重试";
      setOwnerOverride((current) => {
        const next = { ...current };
        if (previous.id === dialogItem.advisorId) {
          delete next[leadId];
        } else {
          next[leadId] = previous;
        }
        return next;
      });
      setDialogError(message);
      setRowError((current) => ({ ...current, [leadId]: message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="board-card" data-testid="overdue-card">
      <header className="board-card-head">
        <h2 className="board-card-title">超时与即将回收</h2>
        <p className="board-card-sub">阶段停留超时与距回收不足的线索；可将线索转派给团队内其他顾问</p>
      </header>
      <table className="board-table board-table-overdue" data-testid="overdue-table" data-row-count={items.length}>
        <thead>
          <tr>
            <th scope="col" className="is-text">企业名</th>
            <th scope="col" className="is-text">负责人</th>
            <th scope="col" className="is-text">阶段</th>
            <th scope="col" className="is-text">已停留 / 距回收</th>
            <th scope="col" className="is-text">操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const owner = ownerOf(item);
            const error = rowError[item.leadId];
            const reclaiming = item.daysToReclaim <= 3;
            return (
              <tr
                key={item.leadId}
                data-testid={"overdue-row-" + item.leadId}
                data-lead-id={item.leadId}
                data-owner-id={owner.id}
                data-owner-name={owner.name}
                data-kind={item.kind}
              >
                <td className="is-text" data-testid={"overdue-company-" + item.leadId}>
                  {item.companyName}
                </td>
                <td className="is-text" data-testid={"overdue-owner-" + item.leadId}>
                  {owner.name}
                </td>
                <td className="is-text" data-testid={"overdue-stage-" + item.leadId}>
                  {STAGE_LABEL[item.stage]}
                </td>
                <td className="is-text" data-testid={"overdue-days-" + item.leadId}>
                  {reclaiming ? "距回收 " + item.daysToReclaim + " 天" : "已停留 " + item.stayedDays + " 天"}
                </td>
                <td className="is-text">
                  <button
                    type="button"
                    className="board-btn board-btn-sm"
                    data-testid={"transfer-btn-" + item.leadId}
                    onClick={() => {
                      setDialogError("");
                      setDialogLeadId(item.leadId);
                    }}
                  >
                    转派
                  </button>
                  <button type="button" className="board-btn board-btn-sm board-btn-ghost" data-testid={"detail-btn-" + item.leadId}>
                    查看详情
                  </button>
                  {error ? (
                    <span className="board-row-error" role="alert" data-testid={"row-error-" + item.leadId}>
                      {error}
                    </span>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {dialogItem ? (
        <TransferDialog
          item={dialogItem}
          candidates={candidatesOf(dialogItem)}
          submitting={submitting}
          errorText={dialogError}
          onCancel={() => {
            setDialogLeadId(null);
            setDialogError("");
          }}
          onConfirm={(toAdvisorId) => {
            void handleConfirm(toAdvisorId);
          }}
        />
      ) : null}
    </section>
  );
}
