# React 15 业务组件库技术选型复盘

## 1. 背景与目标

本项目需要实现一个基于 Vite 2.x、TypeScript 和 React 15 的业务组件库。

核心使用目标：

```tsx
import { Card } from "@companyname/card";

<Card title="订单信息">订单内容</Card>
```

使用方只导入组件，不需要手动导入组件样式：

```tsx
// 不希望使用方额外编写
import "@companyname/card/style.css";
```

这项要求影响了包结构、构建产物、样式方案、SSR 兼容性和组件生命周期等多项技术选择。

---

## 2. 需求中的关键约束

### 2.1 React 15 兼容

React 15 与现代 React 项目存在明显差异：

- 不能默认使用 Hooks。
- 不依赖 Fragment。
- 不依赖新版 Context API。
- JSX 使用经典 React 转换。
- 组件优先采用 class component。
- React 类型声明需要锁定在 React 15 对应版本。
- 第三方运行时库需要确认是否仍然支持 React 15。

当前 Card 使用：

```tsx
export class Card extends React.PureComponent<CardProps, {}> {
  // ...
}
```

而不是函数组件和 Hooks。

### 2.2 Vite 2.x 约束

项目明确使用 Vite 2.x，因此不能直接假定最新版 Vite 的配置、插件和构建行为可用。

当前锁定版本：

```json
{
  "vite": "2.9.18",
  "typescript": "4.9.5"
}
```

构建配置需要使用 Vite 2 和对应 Rollup 版本支持的 API。

### 2.3 npm 包命名约束

以下导入：

```ts
import { Card } from "@companyName/Card";
```

在 npm 语义中表示一个独立的 scoped package：

```text
scope   = companyName
package = Card
```

它不是某个组件集合包下的普通子路径。

标准 npm 包名不能包含大写字母，因此正式发布名应使用：

```ts
import { Card } from "@companyname/card";
```

如果公司内部必须保留 `@companyName/Card`，需要通过以下方式之一解决：

- 内部私有 registry 支持该命名。
- 在使用方构建配置中增加 alias。
- 在公司脚手架中统一映射逻辑。

---

## 3. 组件库目录架构选择

### 3.1 单包源码目录

常见形式：

```text
src/components/
├─ Card/
├─ Button/
└─ Modal/
```

这种结构更适合统一入口：

```ts
import { Card, Button } from "@companyname/components";
```

或者使用子路径导出：

```ts
import { Card } from "@companyname/components/Card";
```

### 3.2 多包 workspace

当前需求希望每个组件以 scope 下的独立包存在，因此采用：

```text
packages/
├─ Card/
├─ Button/
└─ Modal/
```

每个组件包都可以：

- 独立构建。
- 独立测试。
- 独立发布。
- 独立控制版本。
- 独立声明依赖。

最终选择 pnpm workspace：

```text
.
├─ build/                    # 共享构建逻辑
├─ packages/
│  └─ Card/
│     ├─ src/
│     │  ├─ style/
│     │  ├─ Card.tsx
│     │  ├─ entry.ts
│     │  └─ index.ts
│     ├─ package.json
│     ├─ tsconfig.json
│     └─ vite.config.ts
├─ examples/
│  └─ basic/                 # 真实消费组件包的演示应用
├─ scripts/
├─ package.json
├─ pnpm-workspace.yaml
└─ tsconfig.json
```

### 3.3 选择 workspace 的原因

- 与 `@scope/component` 的发布模型一致。
- 新组件可以复制现有包结构快速创建。
- 共享 TypeScript 和 Vite 配置，减少重复维护。
- 演示应用可以通过 `workspace:*` 真实消费组件包。
- 后续可以引入 Changesets 管理独立包版本。

---

## 4. React 和 ReactDOM 的依赖策略

React 和 ReactDOM 不应该打进组件库产物。

如果组件库内部包含一份 React，而业务项目又包含另一份 React，可能导致：

- 包体积增大。
- 页面中同时存在两份 React。
- Context、组件树或第三方生态行为异常。
- 不同 React 补丁版本发生兼容问题。

因此在 Vite/Rollup 中配置：

```ts
external: ["react", "react-dom"]
```

并在组件包中声明：

```json
{
  "peerDependencies": {
    "react": ">=15.0.0 <16.0.0",
    "react-dom": ">=15.0.0 <16.0.0"
  }
}
```

这表示 React 由使用方提供，组件库只声明自己支持的版本范围。

---

## 5. 构建产物选择

组件包同时输出：

```text
dist/
├─ es/index.js
├─ cjs/index.js
└─ types/
   ├─ Card.d.ts
   └─ index.d.ts
```

包入口声明：

```json
{
  "main": "dist/cjs/index.js",
  "module": "dist/es/index.js",
  "types": "dist/types/index.d.ts"
}
```

各产物的职责：

- ESM：供 Vite、Webpack、Rollup 等现代构建工具使用。
- CommonJS：兼容旧 Node.js 工具链和旧构建环境。
- TypeScript 声明：为使用方提供类型检查和编辑器提示。

Vite 负责 JavaScript 和 CSS 构建，`tsc` 单独负责生成类型声明。

---

## 6. 样式交付方案比较

“使用方不手动导入 CSS”至少可以通过三种方式实现。

### 6.1 方案 A：组件入口自动导入独立 CSS

组件包内部：

```ts
import "./style.css";
export { Card };
```

使用方仍然只需要：

```ts
import { Card } from "@companyname/card";
```

#### 优点

- CSS 可以独立缓存。
- 浏览器可以并行下载和预加载 CSS。
- 更符合现代 Vite、Webpack 和 Rollup 的常规处理方式。
- 更容易进行 SSR 样式提取。
- JavaScript 包体积相对更小。

#### 缺点

- 使用方构建工具必须支持 CSS import。
- 直接在 Node.js 中加载组件入口可能无法处理 CSS。
- 特殊 SSR、测试和微前端环境可能需要额外配置。

### 6.2 方案 B：构建时将 CSS 注入 JavaScript

这是当前采用的方案。

Vite 先生成 CSS asset，自定义 Rollup 插件随后：

1. 遍历构建产物。
2. 找到所有 `.css` asset。
3. 合并 CSS 内容。
4. 删除独立 CSS 文件。
5. 生成创建 `<style>` 的运行时代码。
6. 将代码添加到入口 JavaScript 前面。

最终浏览器执行类似代码：

```js
(function () {
  if (typeof document === "undefined") return;

  var id = "companyname-card-styles";
  if (document.getElementById(id)) return;

  var style = document.createElement("style");
  style.id = id;
  style.appendChild(
    document.createTextNode("/* 编译后的组件 CSS */")
  );

  document.head.appendChild(style);
})();
```

#### 优点

- 消费端真正零 CSS 配置。
- 只要能够执行 JavaScript，就能获得组件样式。
- 不依赖使用方配置 CSS loader。
- 样式与组件版本一起交付。
- 适合单组件、单入口的小型业务包。

#### 缺点

- CSS 不能单独缓存和预加载。
- JavaScript 体积增加。
- JS 执行前可能出现短暂的无样式闪烁。
- 严格 CSP 环境可能禁止动态插入内联样式。
- SSR 只能做到不报错，不能自动输出服务端样式。
- 多入口构建需要准确处理入口和 CSS 的依赖关系。

### 6.3 方案 C：CSS-in-JS

典型方案包括 styled-components 和 Emotion。

```tsx
const Button = styled.button`
  color: ${props => props.danger ? "red" : "blue"};
`;
```

#### 优点

- 很适合根据 props 动态生成样式。
- 组件与样式高度内聚。
- 主题系统和 ThemeProvider 能力通常更成熟。
- 部分方案支持自动管理规则和服务端样式收集。

#### 缺点

- 增加运行时依赖和包体积。
- 运行时需要序列化样式、生成类名和插入规则。
- React 15 需要使用仍然兼容的旧版 CSS-in-JS 运行库。
- SSR hydration 配置更加复杂。
- 调试生成类名和动态样式的成本较高。
- CSP 通常仍然需要 nonce 配置。

---

## 7. 当前方案与 CSS-in-JS 的本质差异

当前方案虽然把 CSS 放进了 JavaScript，但并不是典型的 CSS-in-JS。

当前方案：

```text
在 .css 文件中编写样式
→ 构建期编译和压缩
→ 以字符串形式放入 JS
→ 运行时只负责插入一次
```

典型 CSS-in-JS：

```text
在 JavaScript/TypeScript 中定义样式
→ 运行时读取 props 和主题
→ 生成或选择 CSS 规则
→ 动态插入样式
```

当前方案更接近“静态 CSS 的 JavaScript 交付方式”，而不是“运行时样式系统”。

---

## 8. CSS Modules 兼容性

当前注入插件可以兼容 CSS Modules，因为插件处理的是 Vite 编译后的 CSS。

CSS Modules 流程：

```text
index.module.css
      ↓
Vite 编译
      ├─ JS 类名映射
      └─ 哈希化 CSS
                ↓
      注入插件处理 CSS asset
```

组件中：

```tsx
import styles from "./style/index.module.css";

export class Card extends React.Component {
  public render(): JSX.Element {
    return <div className={styles.card}>Card</div>;
  }
}
```

Vite 生成类名映射：

```js
var styles = {
  card: "_card_a8f31_1"
};
```

生成的 CSS：

```css
._card_a8f31_1 {
  padding: 20px;
}
```

注入插件只删除 CSS asset，不会删除 JavaScript 中的类名映射。

需要增加 TypeScript 声明：

```ts
declare module "*.module.css" {
  const classes: {
    readonly [key: string]: string;
  };

  export default classes;
}
```

对于 React 15 业务组件库，推荐组合：

```text
CSS Modules
+ CSS Variables
+ 构建时自动交付样式
```

它能兼顾类名隔离、有限动态主题、较低运行时成本和 React 15 兼容性。

---

## 9. `entry.ts` 与 `index.ts` 分离的原因

当前组件包包含：

```text
entry.ts    构建入口
index.ts    公共 API 和类型入口
Card.tsx    组件实现
```

`entry.ts` 负责导入普通 CSS：

```ts
import "./style/index.css";
export * from "./index";
```

`index.ts` 只负责导出公共 API：

```ts
export { Card } from "./Card";
export type { CardProps } from "./Card";
```

分离原因是避免最终类型声明意外引用已经被注入插件删除的 CSS 文件。

如果使用 CSS Modules，因为组件必须读取 `styles.card` 映射，CSS Module 应直接在组件文件中导入。

---

## 10. 样式注入插件的设计边界

### 10.1 单入口假设

当前插件将所有 CSS 合并后注入所有入口。

这适合：

```text
一个组件包
一个构建入口
一个 CSS bundle
```

如果未来一个包出现多个按需入口：

```text
Card/header
Card/body
Card/compact
```

当前实现会将全部 CSS 注入每个入口，造成重复和无关样式。

届时需要建立：

```text
入口 chunk → 对应 CSS asset
```

的依赖映射，而不是全量合并。

### 10.2 `styleId` 去重

当前使用固定 ID：

```html
<style id="companyname-card-styles">
```

优点是同一组件被多次导入时不会重复插入样式。

缺点是同时加载两个 Card 版本时可能发生冲突：

```text
@companyname/card@1
@companyname/card@2
```

后加载版本发现 ID 已存在后会跳过样式注入。

更稳妥的方式是让 ID 包含版本或 CSS 哈希：

```text
companyname-card-0.1.0
```

或者：

```text
companyname-card-a83f26
```

### 10.3 SSR 边界

当前运行时代码包含：

```js
if (typeof document === "undefined") return;
```

这只能保证：

- 服务端执行组件模块时不会报错。

不能保证：

- 服务端 HTML 中包含组件样式。
- Hydration 前不会出现无样式闪烁。
- 可以提取关键 CSS。

因此当前状态是“SSR 安全”，不是“完整 SSR 样式支持”。

### 10.4 CSP 边界

严格 CSP 可能禁止动态插入 `<style>`。

完整支持需要：

- 接受外部传入的 nonce。
- 将 nonce 设置到创建的 `<style>` 上。
- 或改用独立 CSS 文件。

---

## 11. 组件卸载与样式卸载

当前方案在 JavaScript 模块第一次执行时注入样式：

```text
导入模块
→ 插入 <style>
→ 浏览器模块缓存保留
```

React 组件卸载只销毁组件实例，不会卸载 JavaScript 模块，因此样式不会自动删除。

如果必须在最后一个实例卸载时移除样式，需要引用计数：

```text
第一个 Card 挂载  → count = 1，插入样式
第二个 Card 挂载  → count = 2
一个 Card 卸载    → count = 1，保留样式
最后一个 Card 卸载 → count = 0，删除样式
```

React 15 可以通过生命周期调用：

```tsx
class Card extends React.Component {
  public componentDidMount() {
    acquireCardStyles();
  }

  public componentWillUnmount() {
    releaseCardStyles();
  }
}
```

但普通组件库通常不建议按组件实例删除样式，原因包括：

- `<style>` 占用的内存通常很小。
- 频繁挂载和卸载会重复解析 CSS。
- 可能产生样式闪烁。
- 退出动画可能被中断。
- Portal 中可能仍有节点使用样式。
- 共享样式和异步 chunk 会让引用计数复杂化。

推荐默认策略：

```text
首次导入时注入
→ 页面生命周期内保留
→ 防止重复注入
```

只有微前端或可卸载插件系统需要重点考虑样式卸载，而且更适合以“子应用”为粒度统一管理，而不是每个组件实例分别管理。

---

## 12. 演示应用的作用

`examples/basic` 不只是视觉展示，也是一项消费端集成测试。

它通过 workspace 真实依赖：

```json
{
  "dependencies": {
    "@companyname/card": "workspace:*"
  }
}
```

演示源码只导入：

```ts
import { Card } from "@companyname/card";
```

没有导入 Card CSS，因此可以验证：

- 包入口是否正确。
- ESM 产物是否可消费。
- React 是否正确 external。
- 类型声明是否有效。
- CSS 是否自动注入。
- 使用方是否真的无需手动配置组件样式。

---

## 13. 当前推荐结论

在以下前提下：

- React 15。
- 业务组件为主。
- 每个组件独立发布。
- 动态主题需求有限。
- 希望消费端零 CSS 配置。
- 当前以单组件、单入口为主。

推荐方案为：

```text
pnpm workspace 多包架构
+ Vite 2 library mode
+ TypeScript 独立生成类型
+ React/ReactDOM peer dependency
+ CSS Modules
+ CSS Variables
+ 静态 CSS 构建后自动注入
```

如果使用方全部是现代 Vite/Webpack 项目，并且更加看重缓存、SSR 和 CSP，建议将样式交付调整为：

```text
组件入口自动 import 独立 CSS
```

使用方依旧只导入组件，但构建产物保留独立 CSS 文件。

如果组件存在大量根据 props 实时计算的样式，或者需要复杂的跨组件主题系统，再评估 CSS-in-JS。

---

## 14. 尚未完成的工程化能力

当前实现解决了：

- workspace 结构。
- Card 组件。
- ESM/CJS 构建。
- TypeScript 声明。
- React peer dependency。
- CSS 自动注入。
- 基础演示应用。

正式组件库仍建议补充：

- 单元测试和 DOM 交互测试。
- ESLint、Stylelint 和 Prettier。
- Storybook 或组件文档站点。
- API 声明检查。
- Changesets 和版本发布流程。
- CI 构建与发布。
- 发布包内容检查。
- Source map。
- 浏览器兼容目标。
- CSS 自动前缀。
- CSP nonce。
- SSR 样式提取。
- 多入口 CSS 依赖映射。
- 多版本样式隔离。
- 可访问性测试。

---

## 15. 后续决策检查清单

新增组件或调整构建方案时，可以使用以下问题复核：

- 组件是独立 npm 包，还是统一包的子路径？
- 包名是否满足 npm 全小写规则？
- 是否仍然需要严格支持 React 15？
- React 和 ReactDOM 是否保持 external 和 peer dependency？
- 使用方的构建工具是否能处理 CSS import？
- 是否需要完整 SSR 样式输出？
- 是否存在严格 CSP？
- 是否需要动态主题或根据 props 计算样式？
- 一个包是否存在多个构建入口？
- 样式是否需要按入口拆分？
- 是否可能同时加载组件的多个版本？
- `styleId` 是否包含版本或内容哈希？
- 是否真的需要在组件卸载时删除样式？
- 演示应用是否通过真实发布入口消费组件？
- 发布包是否只包含必要产物？

这份检查清单的目标不是让所有组件使用同一种方案，而是确保每次选择都建立在明确的运行环境、发布模型和维护成本之上。

---

## 16. Webpack 4 消费端兼容性

### 16.1 能否实现相同的自动加载效果

可以。

当前 Button 的 ESM 构建入口包含：

```js
import "./style.css";
```

Webpack 4 解析 `@companyname/button` 时会优先读取包的 `module` 字段，随后继续处理入口中的 CSS import。

消费代码仍然只有：

```tsx
import { Button } from "@companyname/button";

<Button>确认提交</Button>
```

使用方不需要直接编写：

```ts
import "@companyname/button/dist/es/style.css";
```

但 Webpack 必须配置能够处理 CSS 的 loader 链。

Webpack 4 loader 文档：

- [Webpack 4 Loaders](https://v4.webpack.js.org/concepts/loaders/)
- [Webpack 4 css-loader](https://v4.webpack.js.org/loaders/css-loader/)

### 16.2 `css-loader` 的职责

`css-loader` 主要负责：

- 解析 CSS 文件。
- 处理 `@import`。
- 处理 `url()`。
- 将 CSS 转换为 Webpack 可以参与模块依赖图的 JavaScript 模块。

`css-loader` 本身不会：

- 创建 `<style>`。
- 创建 `<link>`。
- 将样式自动应用到页面。

因此仅配置：

```js
{
  test: /\.css$/,
  use: ["css-loader"]
}
```

只能完成 CSS 模块解析，不能完整实现页面样式交付。

还需要根据环境选择：

```text
style-loader
```

或者：

```text
mini-css-extract-plugin
```

### 16.3 开发环境：`style-loader + css-loader`

配置示例：

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.css$/,
        use: [
          "style-loader",
          "css-loader"
        ]
      }
    ]
  }
};
```

loader 从右向左执行：

```text
Button index.js
→ import "./style.css"
→ css-loader 解析 CSS
→ style-loader 将 CSS 插入 DOM
→ 样式生效
```

优点：

- 配置简单。
- 开发环境反馈快。
- 适合 Webpack Dev Server 和 HMR。

缺点：

- 样式最终仍由 JavaScript 创建 `<style>`。
- CSS 没有作为独立文件加载。
- 与 Card 的运行时注入方案具有相似的 CSP 风险。
- 不属于严格意义上的“独立 CSS 交付”。

style-loader 文档：

- [Webpack style-loader](https://webpack.js.org/loaders/style-loader/)

### 16.4 生产环境：提取独立 CSS

如果希望保持 Button 当前“方案一”的目标，应使用：

```text
mini-css-extract-plugin
+ css-loader
+ html-webpack-plugin
```

Webpack 4 配置示例：

```js
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  resolve: {
    mainFields: ["browser", "module", "main"]
  },

  module: {
    rules: [
      {
        test: /\.css$/,
        use: [
          MiniCssExtractPlugin.loader,
          "css-loader"
        ]
      }
    ]
  },

  plugins: [
    new MiniCssExtractPlugin({
      filename: "assets/[name].[contenthash:8].css",
      chunkFilename: "assets/[id].[contenthash:8].css"
    }),

    new HtmlWebpackPlugin({
      template: "./public/index.html"
    })
  ]
};
```

处理流程：

```text
业务代码导入 @companyname/button
→ Webpack 读取 Button 的 module 入口
→ 发现 import "./style.css"
→ css-loader 解析 CSS
→ MiniCssExtractPlugin 提取 CSS asset
→ HtmlWebpackPlugin 在 HTML 中生成 <link>
```

最终页面类似：

```html
<link
  rel="stylesheet"
  href="/assets/main.8f31ca2d.css"
/>
```

这样可以获得：

- 使用方不手动导入 Button CSS。
- 构建产物保留独立 CSS。
- CSS 可以单独缓存。
- CSS 可以并行加载。
- `style-src 'self'` 的 CSP 更容易配置。

Webpack 4 文档说明，HtmlWebpackPlugin 可以把构建得到的 CSS asset 作为 `<link>` 添加到生成的 HTML：

- [Webpack 4 HtmlWebpackPlugin](https://v4.webpack.js.org/plugins/html-webpack-plugin/)

### 16.5 开发和生产环境的组合配置

可以根据环境切换 loader：

```js
const MiniCssExtractPlugin = require("mini-css-extract-plugin");

const isProduction = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      {
        test: /\.css$/,
        use: [
          isProduction
            ? MiniCssExtractPlugin.loader
            : "style-loader",
          "css-loader"
        ]
      }
    ]
  },

  plugins: [
    isProduction
      ? new MiniCssExtractPlugin({
          filename: "assets/[name].[contenthash:8].css"
        })
      : null
  ].filter(Boolean)
};
```

选择结果：

```text
development
→ style-loader
→ JavaScript 动态插入样式
→ 更适合开发体验

production
→ MiniCssExtractPlugin
→ 输出独立 CSS
→ 更适合缓存、性能和 CSP
```

不要在同一条 CSS loader 链中同时使用 `style-loader` 和 `MiniCssExtractPlugin.loader`。

### 16.6 Webpack 4 的版本锁定

当前最新版 loader 和插件主要面向 Webpack 5，Webpack 4 项目不能直接无版本安装最新版。

可以考虑锁定以下兼容版本：

```json
{
  "devDependencies": {
    "webpack": "4.47.0",
    "webpack-cli": "3.3.12",
    "css-loader": "5.2.7",
    "style-loader": "2.0.0",
    "mini-css-extract-plugin": "1.6.2",
    "html-webpack-plugin": "4.5.2"
  }
}
```

不建议：

```bash
npm install css-loader@latest
npm install mini-css-extract-plugin@latest
```

老项目应当：

- 明确锁定版本。
- 提交 lockfile。
- 在升级 loader 前检查 peer dependency。
- 在 CI 中执行完整构建验证。
- 避免只根据最新文档复制 Webpack 5 配置。

### 16.7 不要排除组件包中的 CSS

Button 的 CSS 位于：

```text
node_modules/
└─ @companyname/
   └─ button/
      └─ dist/
         └─ es/
            └─ style.css
```

如果 CSS rule 配置：

```js
{
  test: /\.css$/,
  exclude: /node_modules/,
  use: [
    MiniCssExtractPlugin.loader,
    "css-loader"
  ]
}
```

Webpack 将跳过 Button CSS，导致构建失败或组件没有样式。

推荐让 CSS rule 覆盖组件包：

```js
{
  test: /\.css$/,
  use: [
    MiniCssExtractPlugin.loader,
    "css-loader"
  ]
}
```

如果业务项目必须排除大部分 `node_modules`，可以显式 include：

```js
const path = require("path");

module.exports = {
  module: {
    rules: [
      {
        test: /\.css$/,
        include: [
          path.resolve(__dirname, "src"),
          path.dirname(
            require.resolve("@companyname/button/package.json")
          )
        ],
        use: [
          MiniCssExtractPlugin.loader,
          "css-loader"
        ]
      }
    ]
  }
};
```

### 16.8 Tree-shaking 与 CSS 副作用

CSS import 的作用是改变页面样式，属于副作用。

如果组件包错误声明：

```json
{
  "sideEffects": false
}
```

Webpack 在优化过程中可能认为 CSS import 可以被删除。

当前 Button 包采用：

```json
{
  "sideEffects": [
    "*.css",
    "**/*.css"
  ]
}
```

这可以明确告诉 Webpack：

```text
JavaScript 可以参与 tree-shaking
CSS 文件必须保留
```

### 16.9 JavaScript 语法兼容性

Webpack 4 能够打包 ESM，但 Webpack 本身不负责把所有现代 JavaScript 语法转换为旧浏览器可执行语法。

当前组件构建产物可能包含：

- `class`。
- 对象展开。
- ES module。
- 其他 ES2015+ 语法。

如果业务项目需要支持 IE11 等旧浏览器，需要：

- 组件库发布前增加 Babel ES5 构建。
- 或让使用方的 Babel 转译指定组件包。

使用方 Babel rule 常见写法：

```js
{
  test: /\.js$/,
  include: [
    path.resolve(__dirname, "src"),
    path.dirname(
      require.resolve("@companyname/button/package.json")
    )
  ],
  use: {
    loader: "babel-loader",
    options: {
      presets: [
        ["@babel/preset-env", {
          targets: {
            ie: "11"
          }
        }]
      ]
    }
  }
}
```

React 15 不代表必须支持 IE11，但两者经常同时出现在旧业务系统中，因此浏览器目标需要单独确认。

### 16.10 Webpack 4 方案结论

Webpack 4 可以完整消费当前 Button 包，并实现：

```tsx
import { Button } from "@companyname/button";
```

同时无需手动导入 Button CSS。

推荐选择：

```text
开发环境：
style-loader + css-loader

生产环境：
mini-css-extract-plugin + css-loader + html-webpack-plugin
```

如果系统采用严格 CSP，生产环境应优先提取独立 CSS，不应依赖 style-loader 动态创建 `<style>`。

最终兼容性不仅取决于组件包，还取决于使用方是否满足：

- CSS rule 覆盖 `node_modules/@companyname/button`。
- loader 与 Webpack 4 版本兼容。
- CSS 被声明为副作用。
- HTML 正确引用提取后的 CSS。
- 旧浏览器场景正确转译组件 JavaScript。
