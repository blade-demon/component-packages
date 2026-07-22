import * as React from "react";
import * as ReactDOM from "react-dom";
import { Button } from "@companyname/button";
import { Card } from "@companyname/card";
import "./page.css";

class Demo extends React.Component<{}, { loading: boolean }> {
  public state = {
    loading: false,
  };

  public render(): JSX.Element {
    return (
      <main className="demo">
        <header className="demo__header">
          <span className="demo__eyebrow">COMPONENT PLAYGROUND</span>
          <h1>Card 与 Button</h1>
          <p>
            React 15 + TypeScript + Vite 2。Card 将 CSS 注入 JS， Button
            自动引用独立 CSS 文件。
          </p>
        </header>

        <section className="demo__grid">
          <Card title="订单概览" extra={<a href="#orders">查看全部</a>}>
            <dl className="metrics">
              <div>
                <dt>今日订单</dt>
                <dd>128</dd>
              </div>
              <div>
                <dt>成交金额</dt>
                <dd>¥32,680</dd>
              </div>
            </dl>
          </Card>

          <Card title="Button 状态">
            <p className="content">
              独立 CSS 由 Button 的 JavaScript 入口自动引用。
            </p>
            <div className="button-showcase">
              {/* <Button size="small">小按钮</Button> */}
              {/* <Button size="small">小按钮</Button>
              <Button variant="secondary">次按钮</Button>
              <Button variant="danger" size="large">危险操作</Button> */}
            </div>
          </Card>

          <Card title="交互状态" className="wide-card">
            <p className="content">
              Loading 状态会禁用按钮，并展示组件内置的加载动画。
            </p>
            <div className="button-showcase">
              {/* <Button
                loading={this.state.loading}
                onClick={() => this.setState({ loading: true })}
              >
                {this.state.loading ? "正在提交" : "提交订单"}
              </Button>
              <Button
                variant="secondary"
                disabled={!this.state.loading}
                onClick={() => this.setState({ loading: false })}
              >
                重置
              </Button>
              <Button disabled>禁用状态</Button> */}
            </div>
          </Card>
        </section>

        <footer>
          <code>{'import { Button } from "@companyname/button";'}</code>
          <span className="delivery-note">入口自动加载 dist/es/style.css</span>
        </footer>
      </main>
    );
  }
}

ReactDOM.render(<Demo />, document.getElementById("app"));
