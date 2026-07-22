import * as React from "react";
import * as ReactDOM from "react-dom";
import { Button } from "@companyname/button";
import { Card } from "@companyname/card";
import "./page.css";

class Webpack4Demo extends React.Component<{}, { loading: boolean }> {
  public state = { loading: false };

  public render(): JSX.Element {
    return (
      <main className="demo">
        <header>
          <span className="eyebrow">WEBPACK 4 EXAMPLE</span>
          <h1>老构建链也能直接消费组件</h1>
          <p>这个示例使用 React 15、TypeScript 和 webpack 4 构建。</p>
        </header>

        <Card title="webpack 4 消费验证" extra={<code>@companyname/*</code>}>
          <p>Card 的样式由组件运行时注入，Button 的 CSS 由 webpack loader 处理。</p>
          <div className="actions">
            <Button
              loading={this.state.loading}
              onClick={() => this.setState({ loading: true })}
            >
              {this.state.loading ? "正在构建" : "开始构建"}
            </Button>
            <Button
              variant="secondary"
              disabled={!this.state.loading}
              onClick={() => this.setState({ loading: false })}
            >
              重置
            </Button>
          </div>
        </Card>
      </main>
    );
  }
}

ReactDOM.render(<Webpack4Demo />, document.getElementById("app"));
