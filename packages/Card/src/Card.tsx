import * as React from "react";

export interface CardProps {
  title?: React.ReactNode;
  extra?: React.ReactNode;
  bordered?: boolean;
  loading?: boolean;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  children?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  [htmlAttribute: string]: any;
}

export class Card extends React.PureComponent<CardProps, {}> {
  public static defaultProps: Partial<CardProps> = {
    bordered: true,
    loading: false
  };

  public render(): JSX.Element {
    var props = this.props;
    var title = props.title;
    var extra = props.extra;
    var bordered = props.bordered;
    var loading = props.loading;
    var className = props.className;
    var children = props.children;
    var rest: { [key: string]: any } = {};

    Object.keys(props).forEach(function (key) {
      if (
        key !== "title" &&
        key !== "extra" &&
        key !== "bordered" &&
        key !== "loading" &&
        key !== "className" &&
        key !== "children"
      ) {
        rest[key] = props[key];
      }
    });

    var classes = [
      "company-card",
      bordered ? "company-card--bordered" : "",
      loading ? "company-card--loading" : "",
      className || ""
    ].filter(Boolean).join(" ");

    return (
      <div {...rest} className={classes}>
        {title || extra ? (
          <div className="company-card__head">
            {title ? <div className="company-card__title">{title}</div> : null}
            {extra ? <div className="company-card__extra">{extra}</div> : null}
          </div>
        ) : null}
        <div className="company-card__body">
          {loading ? (
            <div className="company-card__skeleton" aria-label="loading">
              <span />
              <span />
              <span />
            </div>
          ) : children}
        </div>
      </div>
    );
  }
}
