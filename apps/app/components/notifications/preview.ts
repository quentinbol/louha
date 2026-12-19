const LENGTH = 180;

/** The first words of an answer on one line, without Markdown signs (see toPlainAnswer for blocks). */
export const previewOf = (markdown: string) =>
  markdown
    .replace(/^\s*\|.*$/gm, "")
    .replace(/^\s*(?:#{1,6}|>|[-*•]|\d+\.)\s+/gm, "")
    .replace(/\[!\w+\]/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`|]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LENGTH);
