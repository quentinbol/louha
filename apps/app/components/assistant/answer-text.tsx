import { type Inline, toBlocks } from "./answer-blocks";

const Runs = ({ runs }: { runs: Inline[] }) =>
  runs.map((run, i) =>
    run.bold ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: runs never move.
      <strong key={i} className="font-semibold text-foreground">
        {run.text}
      </strong>
    ) : (
      run.text
    ),
  );

/** Claude's answer: paragraphs, lists and bold, key figures in the darker ink. */
export function AnswerText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3 text-sm leading-[1.7] text-foreground/75">
      {toBlocks(text).map((block, i) => {
        const key = `block-${i}`;
        if (block.kind === "heading") {
          return (
            <p key={key} className="font-semibold text-foreground">
              <Runs runs={block.text} />
            </p>
          );
        }
        if (block.kind === "paragraph") {
          return (
            <p key={key}>
              {block.lines.map((line, j) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: lines never move.
                <span key={j} className="block">
                  <Runs runs={line} />
                </span>
              ))}
            </p>
          );
        }
        const List = block.ordered ? "ol" : "ul";
        return (
          <List
            key={key}
            className={block.ordered ? "list-decimal space-y-1 pl-5" : "list-disc space-y-1 pl-5"}
          >
            {block.items.map((item, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: items never move.
              <li key={j} className="marker:text-muted-foreground">
                <Runs runs={item} />
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
