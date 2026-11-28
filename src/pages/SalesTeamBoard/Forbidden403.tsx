/** 顾问访问团队看板时渲染的 403 页：标题 + 说明 + 返回入口，不重定向。 */
export function Forbidden403() {
  return (
    <main className="board-403" data-testid="board-403" data-route="/sales/team" data-reason="role-consultant">
      <div className="board-403-card">
        <span className="board-403-code" data-testid="board-403-code">
          403
        </span>
        <h1 className="board-403-title" data-testid="board-403-title">
          无权访问
        </h1>
        <p className="board-403-desc" data-testid="board-403-desc">
          该页面仅招商主管与会所负责人可访问
        </p>
        <p className="board-403-hint" data-testid="board-403-hint">
          当前身份为顾问，如需查看团队负荷与转化数据，请联系所在团队的主管。
        </p>
      </div>
    </main>
  );
}
