# CompanyName React Components

基于 pnpm workspace 的 React 15 业务组件库。每个 `packages/*` 目录都是一个
可以独立构建、测试和发布的 npm 包。

## 目录结构

```text
.
├─ build/                    # 共享 Vite 插件和构建配置
├─ packages/
│  ├─ Card/                  # CSS 注入 JavaScript
│  └─ Button/                # 独立 CSS，由入口自动引用
│     ├─ src/
│     │  ├─ style/index.css
│     │  ├─ Card.tsx
│     │  ├─ entry.ts         # 构建入口，负责引入样式
│     │  └─ index.ts         # 类型声明入口
│     ├─ package.json
│     ├─ tsconfig.json
│     └─ vite.config.ts
├─ examples/
│  └─ basic/                 # 真实消费 @companyname/card 的演示应用
├─ package.json              # workspace 脚本及统一开发依赖
├─ pnpm-workspace.yaml
└─ tsconfig.json             # 共享 TypeScript 配置
```

Card 组件样式编译进 JavaScript，首次导入时自动注入，无需手动导入 CSS。

```tsx
import * as React from "react";
import { Card } from "@companyName/Card";

export function Example() {
  return (
    <Card title="订单信息" extra={<a href="/orders">查看全部</a>}>
      订单内容
    </Card>
  );
}
```

标准 npm 包名必须全小写，因此公开发布名为 `@companyname/card`。若内部构建系统
要求使用 `@companyName/Card`，需要在使用方配置对应 alias。

## 构建

```bash
npm install
npm run build
```

启动演示：

```bash
pnpm demo
```

webpack 4 示例：

```bash
pnpm demo:webpack4
```

生产构建可运行 `pnpm demo:webpack4:build`，产物输出到 `examples/webpack4/dist`。

演示应用默认运行在 `http://localhost:5173`。

产物包括：

- `packages/Card/dist/es/index.js`：ES module
- `packages/Card/dist/cjs/index.js`：CommonJS
- `packages/Card/dist/types/index.d.ts`：TypeScript 类型

React 和 ReactDOM 被声明为 peer dependency，不会被重复打包进组件库。
