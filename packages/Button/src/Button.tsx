import * as React from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";
export type ButtonSize = "small" | "medium" | "large";

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  htmlType?: "button" | "submit" | "reset";
  loading?: boolean;
  block?: boolean;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  [htmlAttribute: string]: any;
}

export class Button extends React.PureComponent<ButtonProps, {}> {
  public static defaultProps: Partial<ButtonProps> = {
    variant: "primary",
    size: "medium",
    htmlType: "button",
    loading: false,
    block: false,
    disabled: false
  };

  public render(): JSX.Element {
    var props = this.props;
    var variant = props.variant;
    var size = props.size;
    var htmlType = props.htmlType;
    var loading = props.loading;
    var block = props.block;
    var disabled = props.disabled;
    var className = props.className;
    var children = props.children;
    var rest: { [key: string]: any } = {};

    Object.keys(props).forEach(function (key) {
      if (
        key !== "variant" &&
        key !== "size" &&
        key !== "htmlType" &&
        key !== "loading" &&
        key !== "block" &&
        key !== "disabled" &&
        key !== "className" &&
        key !== "children"
      ) {
        rest[key] = props[key];
      }
    });

    var classes = [
      "company-button",
      "company-button--" + variant,
      "company-button--" + size,
      block ? "company-button--block" : "",
      loading ? "company-button--loading" : "",
      className || ""
    ].filter(Boolean).join(" ");

    return (
      <button
        {...rest}
        type={htmlType}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading ? "true" : undefined}
      >
        {loading ? <span className="company-button__spinner" /> : null}
        <span>{children}</span>
      </button>
    );
  }
}
