import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemberTable } from "../src/pages/SalesTeamBoard/MemberTable";
import { OverdueList } from "../src/pages/SalesTeamBoard/OverdueList";
import { ADVISORS } from "../src/mocks/advisors";
import { OVERDUE_ITEMS } from "../src/mocks/overdue";

/**
 * 渲染安全与依赖边界的机器可断言部分：
 * 1) 数据里的尖括号/HTML 片段一律当纯文本渲染，不被当成标记执行；
 * 2) 源码里不存在 dangerouslySetInnerHTML / innerHTML / eval / new Function 这类注入面；
 * 3) 运行时依赖只有 React 生态与 TDesign，且请求地址是同源相对路径，不发往外部主机。
 */
const ROOT = process.cwd();

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const SOURCES = walk(resolve(ROOT, "src"));
const SOURCE_TEXT = SOURCES.map((file) => readFileSync(file, "utf8")).join("\n");

/** 恶意形态的演示数据：尖括号、脚本标签、事件属性。 */
const HOSTILE = '<script>alert(1)</script><img src=x onerror="alert(2)">';

describe("渲染安全：数据按纯文本渲染", () => {
  it("成员表把含脚本标签的顾问名当文本显示，DOM 里不出现 script/img 节点", () => {
    const hostileAdvisor = { ...ADVISORS[0], name: HOSTILE };
    const { container } = render(<MemberTable advisors={[hostileAdvisor]} />);
    const cell = screen.getByTestId("name-text-A-01");
    expect(cell.textContent).toBe(HOSTILE);
    expect(container.querySelectorAll("script").length).toBe(0);
    expect(container.querySelectorAll("img").length).toBe(0);
  });

  it("超时清单把含脚本标签的企业名当文本显示，不产生可执行节点", () => {
    const hostileItem = { ...OVERDUE_ITEMS[0], companyName: HOSTILE };
    const { container } = render(<OverdueList items={[hostileItem]} advisors={ADVISORS} />);
    const cell = screen.getByTestId("overdue-company-L-1042");
    expect(cell.textContent).toBe(HOSTILE);
    expect(container.querySelectorAll("script").length).toBe(0);
    expect(container.querySelectorAll("img").length).toBe(0);
    expect(cell.querySelector("*")).toBeNull();
  });
});

describe("源码里不存在原始 HTML 注入面", () => {
  it("全部 src 下 ts/tsx 都不含 dangerouslySetInnerHTML", () => {
    expect(SOURCE_TEXT).not.toContain("dangerouslySetInnerHTML");
  });

  it("不含 innerHTML / outerHTML 赋值", () => {
    expect(SOURCE_TEXT).not.toMatch(/\.(innerHTML|outerHTML)\s*=/);
  });

  it("不含 eval 与 new Function", () => {
    expect(SOURCE_TEXT).not.toMatch(/\beval\s*\(/);
    expect(SOURCE_TEXT).not.toContain("new Function");
  });

  it("不含 document.write", () => {
    expect(SOURCE_TEXT).not.toContain("document.write");
  });
});

describe("依赖与出网边界", () => {
  it("运行时依赖只有 React 生态与 TDesign", () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
    expect(Object.keys(pkg.dependencies).sort()).toEqual(["react", "react-dom", "react-router-dom", "tdesign-react"]);
  });

  it("请求地址是同源相对路径，不指向外部主机", () => {
    const api = readFileSync(resolve(ROOT, "src/services/api.ts"), "utf8");
    expect(api).toContain('export const API_BASE = "/api";');
    expect(api).not.toMatch(/https?:\/\//);
  });

  it("src 下不出现硬编码的外部主机地址", () => {
    expect(SOURCE_TEXT).not.toMatch(/https?:\/\/(?!\/)[a-z0-9.-]+/i);
    expect(SOURCE_TEXT).not.toMatch(/https?:\/\/\d+\.\d+\.\d+\.\d+/);
  });

  it("每个源文件都是非空的真实实现，不是空壳", () => {
    for (const file of SOURCES) {
      expect(statSync(file).size, file + " 应非空").toBeGreaterThan(100);
    }
  });
});
