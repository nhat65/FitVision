import { Fragment, type ReactNode } from "react"

/**
 * Render markdown tối giản cho tin nhắn chatbot (nội dung do LLM trả về).
 *
 * Hỗ trợ: đoạn văn + xuống dòng, tiêu đề `#`, danh sách `-`/`*`/`•`/`+`
 * (lồng nhẹ), danh sách số `1.`, code block ```, `inline code`,
 * **đậm**, *nghiêng*, ***đậm nghiêng***, liên kết http(s).
 *
 * Cố ý KHÔNG dùng dangerouslySetInnerHTML và không render HTML thô: mọi
 * thứ đều đi qua React (tự escape) nên nội dung model trả về không thể
 * chèn thẻ/script vào trang.
 */

type Block =
  | { type: "p"; lines: string[] }
  | { type: "h"; text: string }
  | { type: "ul"; items: { text: string; depth: number }[] }
  | { type: "ol"; items: { text: string; depth: number }[] }
  | { type: "code"; text: string }
  | { type: "hr" }

function isWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /[A-Za-z0-9]/.test(ch))
}

/** Tìm dấu đóng emphasis hợp lệ (không dính khoảng trắng, không dính marker). */
function findClosing(
  text: string,
  marker: string,
  from: number,
  wordBoundary = false,
): number {
  let idx = text.indexOf(marker, from)
  while (idx !== -1) {
    const prev = text[idx - 1]
    const next = text[idx + marker.length]
    const nextIsMarker = next === marker[0]
    const prevOk = Boolean(prev && !/\s/.test(prev))
    const nextOk = !nextIsMarker && (!wordBoundary || !isWordChar(next))
    if (prevOk && nextOk) return idx
    idx = text.indexOf(marker, idx + marker.length)
  }
  return -1
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let buffer = ""
  let i = 0

  const flush = () => {
    if (!buffer) return
    nodes.push(<Fragment key={nodes.length}>{buffer}</Fragment>)
    buffer = ""
  }

  const push = (node: ReactNode) => {
    flush()
    nodes.push(<Fragment key={nodes.length}>{node}</Fragment>)
  }

  while (i < text.length) {
    const ch = text[i]

    // `inline code`
    if (ch === "`") {
      const end = text.indexOf("`", i + 1)
      if (end > i + 1) {
        push(
          <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-xs">
            {text.slice(i + 1, end)}
          </code>,
        )
        i = end + 1
        continue
      }
    }

    // [nhãn](https://...)
    if (ch === "[") {
      const match = /^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/.exec(
        text.slice(i),
      )
      if (match) {
        push(
          <a
            href={match[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline underline-offset-2 hover:opacity-80"
          >
            {match[1]}
          </a>,
        )
        i += match[0].length
        continue
      }
    }

    // ***đậm nghiêng***
    if (text.startsWith("***", i)) {
      const end = text.indexOf("***", i + 3)
      if (end > i + 3) {
        push(
          <strong className="font-semibold">
            <em>{renderInline(text.slice(i + 3, end))}</em>
          </strong>,
        )
        i = end + 3
        continue
      }
    }

    // **đậm**
    if (text.startsWith("**", i)) {
      const end = text.indexOf("**", i + 2)
      if (end > i + 2) {
        push(
          <strong className="font-semibold">
            {renderInline(text.slice(i + 2, end))}
          </strong>,
        )
        i = end + 2
        continue
      }
    }

    // __đậm__
    if (text.startsWith("__", i) && !isWordChar(text[i - 1])) {
      const end = text.indexOf("__", i + 2)
      if (end > i + 2 && !isWordChar(text[end + 2])) {
        push(
          <strong className="font-semibold">
            {renderInline(text.slice(i + 2, end))}
          </strong>,
        )
        i = end + 2
        continue
      }
    }

    // *nghiêng* — bỏ qua phép nhân kiểu "2 * 3"
    if (ch === "*" && text[i + 1] && !/\s/.test(text[i + 1])) {
      const end = findClosing(text, "*", i + 1)
      if (end !== -1) {
        push(<em>{renderInline(text.slice(i + 1, end))}</em>)
        i = end + 1
        continue
      }
    }

    // _nghiêng_ — tránh biến snake_case như session_id
    if (
      ch === "_" &&
      !isWordChar(text[i - 1]) &&
      text[i + 1] &&
      !/\s/.test(text[i + 1])
    ) {
      const end = findClosing(text, "_", i + 1, true)
      if (end !== -1) {
        push(<em>{renderInline(text.slice(i + 1, end))}</em>)
        i = end + 1
        continue
      }
    }

    buffer += ch
    i += 1
  }

  flush()
  return nodes
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: Extract<Block, { type: "ul" | "ol" }> | null = null
  let code: string[] | null = null

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "p", lines: paragraph })
      paragraph = []
    }
  }
  const flushList = () => {
    if (list) {
      blocks.push(list)
      list = null
    }
  }

  for (const line of lines) {
    const trimmed = line.trim()

    if (/^```/.test(trimmed)) {
      flushParagraph()
      flushList()
      if (code === null) {
        code = []
      } else {
        blocks.push({ type: "code", text: code.join("\n") })
        code = null
      }
      continue
    }
    if (code !== null) {
      code.push(line)
      continue
    }

    if (!trimmed) {
      flushParagraph()
      flushList()
      continue
    }

    // Đường kẻ ngang
    if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) {
      flushParagraph()
      flushList()
      blocks.push({ type: "hr" })
      continue
    }

    // Tiêu đề # ... (chat bong bóng nhỏ nên chỉ cần in đậm)
    const heading = /^#{1,4}\s+(.+)$/.exec(trimmed)
    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({ type: "h", text: heading[1] })
      continue
    }

    // Danh sách gạch đầu dòng
    const bullet = /^(\s*)[-*•+]\s+(.*)$/.exec(line)
    if (bullet) {
      flushParagraph()
      if (!list || list.type !== "ul") {
        flushList()
        list = { type: "ul", items: [] }
      }
      const depth = Math.min(2, Math.floor(bullet[1].length / 2))
      list.items.push({ text: bullet[2], depth })
      continue
    }

    // Danh sách đánh số
    const numbered = /^(\s*)\d+[.)]\s+(.*)$/.exec(line)
    if (numbered) {
      flushParagraph()
      if (!list || list.type !== "ol") {
        flushList()
        list = { type: "ol", items: [] }
      }
      const depth = Math.min(2, Math.floor(numbered[1].length / 2))
      list.items.push({ text: numbered[2], depth })
      continue
    }

    flushList()
    paragraph.push(trimmed)
  }

  if (code !== null) blocks.push({ type: "code", text: code.join("\n") })
  flushList()
  flushParagraph()
  return blocks
}

export function ChatMarkdown({ text }: { text: string }) {
  const blocks = parseBlocks(text)

  return (
    <div className="space-y-2">
      {blocks.map((block, blockIndex) => {
        switch (block.type) {
          case "p":
            return (
              <p key={blockIndex} className="whitespace-pre-wrap">
                {block.lines.map((line, lineIndex) => (
                  <Fragment key={lineIndex}>
                    {lineIndex > 0 && <br />}
                    {renderInline(line)}
                  </Fragment>
                ))}
              </p>
            )
          case "h":
            return (
              <p key={blockIndex} className="font-semibold">
                {renderInline(block.text)}
              </p>
            )
          case "ul":
            return (
              <ul
                key={blockIndex}
                className="list-disc space-y-1 pl-4 marker:text-primary-strong"
              >
                {block.items.map((item, itemIndex) => (
                  <li
                    key={itemIndex}
                    className={item.depth > 0 ? "ml-3 list-[circle]" : undefined}
                  >
                    {renderInline(item.text)}
                  </li>
                ))}
              </ul>
            )
          case "ol":
            return (
              <ol
                key={blockIndex}
                className="list-decimal space-y-1 pl-5 marker:font-medium marker:text-primary-strong"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex} className={item.depth > 0 ? "ml-3" : undefined}>
                    {renderInline(item.text)}
                  </li>
                ))}
              </ol>
            )
          case "code":
            return (
              <pre
                key={blockIndex}
                className="overflow-x-auto rounded-lg bg-background/70 px-2.5 py-2 font-mono text-xs"
              >
                <code>{block.text}</code>
              </pre>
            )
          case "hr":
            return (
              <hr key={blockIndex} className="border-border/60" />
            )
        }
      })}
    </div>
  )
}
