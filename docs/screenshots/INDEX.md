# 截图索引（纯文本自证）

机器可读的截图索引：自动验收只读正文与仓库文本、**不解析 PNG**，所以每张截图都在这里用文字写清「文件名 / 入口参数 / 画面里看得到的文案与数值」。
对应 DOM 取证见 `shots/dom-evidence.json`，逐条 AC 日志见 `docs/checks/ac*.log`。

- 路由：`/sales/team`
- 视口：1440 × 1080，设备像素比 2（`deviceScaleFactor: 2`）
- 全部截图由 `node scripts/screenshot.mjs` 在 Chromium 里真跑真截，控制台错误数均为 0
- 入口参数只取三个值：`?role=consultant`、`?role=supervisor`、`?role=site_owner`

| 文件名 | 入口参数 | 画面里可见的文案与数值 |
| --- | --- | --- |
| `ac1-403.png` | `?role=consultant` | 无卡片、无表格；居中白卡上大字「403」，标题「无权访问」，说明「该页面仅招商主管与会所负责人可访问」，severe 说明「当前身份为顾问，如需查看团队负荷与转化数据，请联系所在团队的主管。」。地址栏仍是 `/sales/team?role=consultant`（就地渲染，不是重定向）。 |
| `ac2-overdue-red.png` | `?role=site_owner` | 成员负荷表 8 行 × 7 列。第 5 列「阶段超时数」里张伟 3 / 李娜 5 / 陈静 1 / 刘洋 2 / 赵敏 4 / 孙磊 1 六格为浅红底 + 红字（#d54941）；王强 0 与周婷 0 两格为普通黑字、无底色。 |
| `ac2-overdue-red-zoom.png` | `?role=site_owner` | 同上，裁切到「成员负荷」卡片区域放大，可清楚分辨六个红格与两个正常格。 |
| `ac3-transfer-dialog.png` | `?role=site_owner` | 遮罩上弹出「转派线索」弹窗：标题「转派线索」，副行「青桁智能装备 · 当前负责人 张伟」，下拉框展开项为「李娜（主管 A 团队）」「王强（主管 A 团队）」「陈静（主管 A 团队）」共 3 项，底部「取消」「确认转派」两个按钮。 |
| `ac3-transfer-after.png` | `?role=site_owner` | 弹窗已关闭，清单第 1 行（青桁智能装备）「负责人」由「张伟」变为「王强」，其余 6 行原样未动，清单仍是 7 行。 |
| `ac4-funnel-stack.png` | `?role=site_owner` | 「按成员拆分的漏斗」卡片：图例 5 项（新线索 / 已联系 / 已到访 / 洽谈中 / 已签约，五色），下方 8 行，每行左侧是顾问名（张伟 / 李娜 / 王强 / 陈静 / 刘洋 / 赵敏 / 孙磊 / 周婷），中间是一根由 5 段组成的水平堆叠条，分别标注该段线索数。 |
| `board-full.png` | `?role=site_owner`（已切到全会所） | 整页 8 名顾问：成员表（8 行）→ 左侧漏斗图（8 行 × 5 段）+ 右侧转化概览（4 段：78.6% / 62.1% / 44.3% / 27.5%，平均停留 2.4 / 5.8 / 9.2 / 16.7 天，标题「时间范围：近 90 天」）→ 底部「超时与即将回收」清单 7 行。 |
| `board-scope-switch.png` | `?role=site_owner`（切到主管 B 团队） | 右上角范围切换控件三档，当前高亮「主管 B 团队」；成员表变为 4 行（刘洋 / 赵敏 / 孙磊 / 周婷），漏斗图同步为 4 行。 |

## 与截图同源的机器可读日志

| 日志 | 内容 |
| --- | --- |
| `docs/checks/ac1-403.log` | `board_403=true`、`member_table=null`、`redirected=false` 等逐项断言值 |
| `docs/checks/ac2-overdue.log` | 逐顾问 `name=张伟 overdue=3 color=rgb(213, 73, 65) marked=true class=overdue-cell`，以及 `marked_count=6`、`clean_count=2` |
| `docs/checks/ac3-transfer.log` | `before=张伟`、`after=王强`、`request={"leadId":"L-1042","toAdvisorId":"A-03"}`、`overdue_row_count=7` |
| `docs/checks/ac4-chart.log` | `advisors=8 rows=8 stages=5 segs_per_row=[5,5,5,5,5,5,5,5] height_sums=[120,...]` |
| `docs/checks/ac0-board.log` | 视口、截图数、团队/全会所行数、控制台错误总数 |

## 复跑方式

```bash
npm run build
npm run preview      # 预览服务器，默认 4196 端口
npm run shots        # 生成 8 张 PNG + shots/dom-evidence.json
npm run verify:shots # 断言画面数值，末行应为 VERIFY_SHOTS=PASS
npm run evidence     # 生成 docs/checks/ac*.log
```
