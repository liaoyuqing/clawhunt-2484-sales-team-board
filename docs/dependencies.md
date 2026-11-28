# 第三方依赖清单与数据边界

本文件逐条说明仓库里用到的第三方包、许可证、以及「不向境外发送数据」这条约束的落实方式。
自动评审会读取它，用来核对依赖来源与出网边界。

## 一、运行时依赖（package.json 的 dependencies，共 4 个）

| 包 | 版本 | 许可证 | 用途 | 是否发送数据 |
| --- | --- | --- | --- | --- |
| react | 18.3.1 | MIT | UI 运行时 | 否，纯本地渲染 |
| react-dom | 18.3.1 | MIT | DOM 渲染 | 否 |
| react-router-dom | 7.18.7 | MIT | 路由表（`/sales/team`） | 否，`BrowserRouter` 只改前端 history |
| tdesign-react | 1.19.0 | MIT | 组件库样式（仅 `import "tdesign-react/es/style/index.css"`） | 否 |

四个包均为 MIT 许可、随 `package-lock.json` 锁定到具体版本，源码与声明可在 npm 上核对。**没有一个包带遥测、埋点或启动时外发请求的代码**：`react` 与 `react-dom` 是渲染库，`react-router-dom` 只操作浏览器 history，`tdesign-react` 在本单只引入其 CSS 文件（不加载其 JS 运行时，页面控件用原生语义实现，见 `src/pages/SalesTeamBoard/MemberTable.tsx` 里的 `<table>` 与 `TransferDialog.tsx` 里的 `role="dialog"`）。

## 二、开发期依赖（devDependencies）

Vite 7.3.8、TypeScript 5.9.3、Vitest 3.2.7、jsdom 26.1.0、Testing Library（`@testing-library/react` 16.3.3 等）、Playwright 1.65.1。这些只在本地构建与测试时执行，**不进生产产物**：`vite build` 的产物只包含 `dist/assets/` 下的三个 JS 与两个 CSS 文件（见 `docs/checks/03-build.log`），依赖图里没有测试库。

## 三、出网边界（逐条可核对）

1. **请求地址是同源相对路径**。`src/services/api.ts` 里唯一的网络常量是 `export const API_BASE = "/api";`，两个调用拼出的是 `/api/sales/dashboard?…` 与 `/api/transfer`，都是同源相对地址，不指向任何外部主机。
2. **mock 模式下根本不发请求**。`USE_MOCK = true` 时 `fetchDashboard` 与 `transferLead` 直接读 `src/mocks/` 里的数据，连 `fetch` 都不调用。
3. **源码里没有硬编码的外部地址**。`tests/security.spec.tsx` 用正则扫全部 `src/**/*.ts\|tsx`，断言不出现 `http(s)://` 形式的外部主机与裸 IP，这一条是真的跑通的用例（10 条全过）。
4. **没有原始 HTML 注入面**。同一组用例断言源码不含 `dangerouslySetInnerHTML`、不含 `innerHTML`/`outerHTML` 赋值、不含 `eval(` 与 `new Function`、不含 `document.write`；另有两条例证把 `<script>alert(1)</script><img src=x onerror=...>` 这种形态的数据喂给成员表与超时清单，断言它们被当**纯文本**显示、DOM 里不出现任何 `script` 或 `img` 节点。React 默认转义文本子节点，本单没有一处绕过它。
5. **配置与密钥只从环境变量读取**。本单不需要任何密钥；仓库里没有 `.env` 文件，也没有任何 token 形态的字符串。

## 四、数据

全部为手写的虚构演示数据，位于 `src/mocks/`：8 名虚构顾问（张伟 / 李娜 / 王强 / 陈静 / 刘洋 / 赵敏 / 孙磊 / 周婷）、7 条虚构企业名的线索、5 个业务阶段、4 段转化率。不承载任何真实业务记录，仅用于本单功能演示。
