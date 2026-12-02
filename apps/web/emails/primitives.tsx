/**
 * Adapted from the locked @react-email component sources; see
 * react-email.LICENSE for their MIT notice. Only this email's API is supported.
 * Attribute and CSS insertion order are intentional: preserve the baseline HTML.
 */
import type { ComponentPropsWithoutRef, CSSProperties, JSX } from "react";

type Props<T extends keyof JSX.IntrinsicElements> = ComponentPropsWithoutRef<T>;
type EmailStyle = CSSProperties & { msoPaddingAlt?: string; msoTextRaise?: number };

export function Html({ children, lang = "en", dir = "ltr", ...props }: Props<"html">) {
  return <html {...props} dir={dir} lang={lang}>{children}</html>;
}

export function Head({ children, ...props }: Props<"head">) {
  // eslint-disable-next-line @next/next/no-head-element -- Email documents require a literal head.
  return <head {...props}>
    <meta content="text/html; charset=UTF-8" httpEquiv="Content-Type" />
    <meta name="x-apple-disable-message-reformatting" />
    {children}
  </head>;
}

const bodySpacing = [
  "margin", "marginTop", "marginBottom", "marginRight", "marginLeft",
  "marginInline", "marginBlock", "marginBlockStart", "marginBlockEnd",
  "marginInlineStart", "marginInlineEnd", "padding", "paddingTop",
  "paddingBottom", "paddingRight", "paddingLeft", "paddingInline",
  "paddingBlock", "paddingBlockStart", "paddingBlockEnd",
  "paddingInlineStart", "paddingInlineEnd",
] as const;

export function Body({ children, style, ...props }: Props<"body">) {
  const bodyStyle: CSSProperties = {
    background: style?.background, backgroundColor: style?.backgroundColor,
  };
  if (style) for (const key of bodySpacing) {
    bodyStyle[key] = style[key] === undefined ? undefined : 0;
  }
  return <body {...props} style={bodyStyle}>
    <table border={0} width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center">
      <tbody><tr><td style={style}>{children}</td></tr></tbody>
    </table>
  </body>;
}

export function Container({ children, style, ...props }: Props<"table">) {
  return <table align="center" width="100%" {...props} border={0} cellPadding="0" cellSpacing="0"
    role="presentation" style={{ maxWidth: "37.5em", ...style }}>
    <tbody><tr style={{ width: "100%" }}><td>{children}</td></tr></tbody>
  </table>;
}

export function Section({ children, style, ...props }: Props<"table">) {
  return <table align="center" width="100%" border={0} cellPadding="0" cellSpacing="0"
    role="presentation" {...props} style={style}>
    <tbody><tr><td>{children}</td></tr></tbody>
  </table>;
}

export function Heading({ as: Tag = "h1", children, style, ...props }:
  Props<"h1"> & { as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" }) {
  return <Tag {...props} style={{ ...style }}>{children}</Tag>;
}

export function Hr({ style, ...props }: Props<"hr">) {
  return <hr {...props} style={{ width: "100%", border: "none", borderTop: "1px solid #eaeaea", ...style }} />;
}

export function Link({ target = "_blank", style, ...props }: Props<"a">) {
  return <a {...props} style={{ color: "#067df7", textDecorationLine: "none", ...style }}
    target={target}>{props.children}</a>;
}

function boxSides(value: string | number | undefined) {
  const values = typeof value === "number" ? [value] : typeof value === "string" ? value.trim().split(/\s+/) : [];
  if (values.length < 1 || values.length > 4) return [undefined, undefined, undefined, undefined];
  return [values[0], values[1] ?? values[0], values[2] ?? values[0], values[3] ?? values[1] ?? values[0]];
}

function margins(style: CSSProperties) {
  let result: Pick<CSSProperties, "marginTop" | "marginRight" | "marginBottom" | "marginLeft"> = {
    marginTop: undefined, marginRight: undefined, marginBottom: undefined, marginLeft: undefined,
  };
  for (const [key, value] of Object.entries(style)) {
    if (key === "margin") {
      const [top, right, bottom, left] = boxSides(value);
      // Upstream's single-value and multi-value paths insert CSS in different orders.
      result = typeof value === "string" && value.trim().split(/\s+/).length > 1
        ? { marginTop: top, marginRight: right, marginBottom: bottom, marginLeft: left }
        : { marginTop: top, marginBottom: bottom, marginLeft: left, marginRight: right };
    } else if (key === "marginTop" || key === "marginRight" || key === "marginBottom" || key === "marginLeft") {
      result[key] = value;
    }
  }
  return result;
}

export function Text({ style, ...props }: Props<"p">) {
  const defaults: CSSProperties = {};
  if (style?.marginTop === undefined) defaults.marginTop = "16px";
  if (style?.marginBottom === undefined) defaults.marginBottom = "16px";
  return <p {...props} style={{ fontSize: "14px", lineHeight: "24px", ...style, ...margins({ ...defaults, ...style }) }} />;
}

export function Preview({ children = "", ...props }: Omit<Props<"div">, "children"> & { children?: string | string[] }) {
  const text = (Array.isArray(children) ? children.join("") : children).substring(0, 150);
  const whitespace = "\u00a0\u200c\u200b\u200d\u200e\u200f\ufeff";
  return <div style={{ display: "none", overflow: "hidden", lineHeight: "1px", opacity: 0, maxHeight: 0, maxWidth: 0 }}
    data-skip-in-text={true} {...props}>
    {text}{text.length < 150 ? <div>{whitespace.repeat(150 - text.length)}</div> : null}
  </div>;
}

function pixels(value: string | number | undefined): number | undefined {
  if (!value) return undefined;
  if (typeof value === "number") return value;
  const match = /^([\d.]+)(px|em|rem|%)$/.exec(value);
  if (!match) return 0;
  const amount = Number.parseFloat(match[1]!);
  return match[2] === "px" ? amount : match[2] === "%" ? amount / 100 * 600 : amount * 16;
}

function padding(style: CSSProperties) {
  let top, right, bottom, left;
  for (const [key, value] of Object.entries(style)) {
    if (key === "padding") [top, right, bottom, left] = boxSides(value);
    else if (key === "paddingTop") top = value;
    else if (key === "paddingRight") right = value;
    else if (key === "paddingBottom") bottom = value;
    else if (key === "paddingLeft") left = value;
  }
  return { paddingTop: pixels(top), paddingRight: pixels(right), paddingBottom: pixels(bottom), paddingLeft: pixels(left) };
}

function fontWidth(width: number): [number, number] {
  if (width === 0) return [0, 0];
  const count = Math.ceil(width / 10);
  return [width / count / 2, count];
}

export function Button({ children, style, target = "_blank", ...props }: Props<"a">) {
  const p = padding(style ?? {});
  const textRaise = ((p.paddingTop ?? 0) + (p.paddingBottom ?? 0)) * 3 / 4;
  const [leftWidth, leftCount] = fontWidth(p.paddingLeft ?? 0);
  const [rightWidth, rightCount] = fontWidth(p.paddingRight ?? 0);
  const outer: EmailStyle = {
    lineHeight: "100%", textDecoration: "none", display: "inline-block", maxWidth: "100%",
    msoPaddingAlt: "0px", ...style, ...p,
  };
  const inner: EmailStyle = {
    maxWidth: "100%", display: "inline-block", lineHeight: "120%", msoPaddingAlt: "0px",
    msoTextRaise: p.paddingBottom === undefined ? undefined : p.paddingBottom * 3 / 4,
  };
  return <a {...props} style={outer} target={target}>
    <span dangerouslySetInnerHTML={{ __html: `<!--[if mso]><i style="mso-font-width:${leftWidth * 100}%;mso-text-raise:${textRaise}" hidden>${"&#8202;".repeat(leftCount)}</i><![endif]-->` }} />
    <span style={inner}>{children}</span>
    <span dangerouslySetInnerHTML={{ __html: `<!--[if mso]><i style="mso-font-width:${rightWidth * 100}%" hidden>${"&#8202;".repeat(rightCount)}&#8203;</i><![endif]-->` }} />
  </a>;
}
