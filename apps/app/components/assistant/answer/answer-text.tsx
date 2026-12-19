import { cn } from "cn";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { memo } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Callout } from "./callout";
import { CodeBlock } from "./code-block";
import { DataTable } from "./data-table";
import { remarkLouha } from "./remark-louha";

const LANGUAGE = /language-(\S+)/;

/** The text and language of a fenced block, read from its <pre> in the HTML tree. */
const readFence = (node: ExtraProps["node"]) => {
  const code = node?.children[0];
  if (code?.type !== "element") return null;
  const text = code.children[0];
  const classes = code.properties.className;
  return {
    language: LANGUAGE.exec(Array.isArray(classes) ? classes.join(" ") : "")?.[1] ?? "",
    position: node?.position?.start.offset ?? 0,
    source: text?.type === "text" ? text.value.trimEnd() : "",
  };
};

const COMPONENTS: Components = {
  h1: ({ children }) => (
    <h3 className="mt-3 text-base font-semibold text-foreground first:mt-0">{children}</h3>
  ),
  h2: ({ children }) => (
    <h3 className="mt-3 text-base font-semibold text-foreground first:mt-0">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-2 font-semibold text-foreground first:mt-0">{children}</h4>
  ),
  h4: ({ children }) => <h5 className="mt-1 font-medium text-foreground first:mt-0">{children}</h5>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  hr: () => <hr className="border-border" />,
  ul: ({ children, className }) => (
    <ul
      className={cn(
        "flex flex-col gap-1 pl-5 marker:text-muted-foreground",
        className?.includes("contains-task-list") ? "list-none pl-0.5" : "list-disc",
      )}
    >
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="flex list-decimal flex-col gap-1 pl-5 marker:text-muted-foreground"
    >
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="[&>ol]:mt-1 [&>p+*]:mt-1 [&>ul]:mt-1">{children}</li>,
  input: ({ checked }) => (
    <input type="checkbox" checked={checked} readOnly disabled className="mr-2 accent-primary" />
  ),
  a: ({ children, href = "", node }) => {
    if (node?.properties.dataReference)
      return (
        <Link
          href={href}
          className="rounded-[5px] bg-accent px-1 py-px font-mono text-[0.86em] whitespace-nowrap text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          {children}
        </Link>
      );
    const className = "font-medium text-primary underline-offset-4 hover:underline";
    if (href.startsWith("/") && !href.startsWith("//"))
      return (
        <Link href={href} className={className}>
          {children}
        </Link>
      );
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" title={href} className={className}>
        {children}
        <ExternalLink aria-hidden className="ml-0.5 inline size-3 align-baseline" />
      </a>
    );
  },
  // Never loaded: an address written by a customer email could leak what the answer says.
  img: ({ alt }) => <span className="text-muted-foreground">[image{alt ? ` : ${alt}` : ""}]</span>,
  code: ({ children }) => (
    <code className="rounded-[5px] bg-muted px-1 py-px font-mono text-[0.86em] text-foreground">
      {children}
    </code>
  ),
  pre: ({ node, children }) => {
    const fence = readFence(node);
    return fence ? <CodeBlock {...fence} /> : <pre>{children}</pre>;
  },
  blockquote: ({ node, children }) => {
    const kind = node?.properties.dataCallout;
    return typeof kind === "string" ? (
      <Callout kind={kind}>{children}</Callout>
    ) : (
      <blockquote className="flex flex-col gap-2 border-l-2 border-border pl-3.5 text-muted-foreground">
        {children}
      </blockquote>
    );
  },
  table: ({ children }) => <DataTable>{children}</DataTable>,
  thead: ({ children }) => <TableHeader>{children}</TableHeader>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children, style }) => <TableHead style={style}>{children}</TableHead>,
  td: ({ children, style }) => (
    <TableCell
      style={style}
      className={cn(
        "whitespace-normal",
        style?.textAlign === "right" && "whitespace-nowrap tabular-nums",
      )}
    >
      {children}
    </TableCell>
  ),
};

const PLUGINS = [remarkGfm, remarkLouha];

/** Claude's answer: Markdown, plus Louha's own blocks. Raw HTML stays text. */
export const AnswerText = memo(function AnswerText({ text }: { text: string }) {
  return (
    <div className="@container flex min-w-0 flex-col gap-3.5 text-sm leading-[1.7] text-foreground/80">
      <Markdown remarkPlugins={PLUGINS} components={COMPONENTS}>
        {text}
      </Markdown>
    </div>
  );
});
