/**
 * Best-effort cleanup and diagnostics for hand-edited catalogue JSON (e.g. the
 * public gist). Auto-fixes common slips ("flase" → false, unquoted keys,
 * comments, trailing commas, smart quotes) and records every change with its
 * row, column and suggested replacement so the site can show the owner what
 * went wrong. Callers still run JSON.parse and schema validation afterwards.
 */

export type JsonIssue = {
  line: number
  column: number
  row: string
  highlightStart: number
  highlightLength: number
  found: string
  shouldBe: string
}

export type RepairAnalysis = {
  text: string
  fixes: JsonIssue[]
  problems: JsonIssue[]
}

export type JsonFailure = {
  message: string
  line: number
  column: number
  row: string
  highlightStart: number
  highlightLength: number
  found: string
  shouldBe: string
}

const LITERAL_FIXES: Record<string, string> = {
  flase: 'false',
  fasle: 'false',
  fales: 'false',
  flse: 'false',
  fals: 'false',
  ture: 'true',
  treu: 'true',
  teur: 'true',
  nul: 'null',
  nulll: 'null',
}

const CANONICAL_LITERALS: Record<string, string> = {
  true: 'true',
  false: 'false',
  null: 'null',
  none: 'null',
}

const SMART_DOUBLE = new Set(['\u201C', '\u201D', '\u201E', '\u201F'])
const SMART_SINGLE = new Set(['\u2018', '\u2019', '\u201A', '\u201B'])
const ODD_SPACES = new Set(['\u00A0', '\u2007', '\u202F'])

const SNIPPET_MAX = 150

function positionAt(text: string, index: number): { line: number; column: number } {
  let line = 1
  let lineStart = 0
  const limit = Math.max(0, Math.min(index, text.length))
  for (let i = 0; i < limit; i += 1) {
    if (text[i] === '\n') {
      line += 1
      lineStart = i + 1
    }
  }
  return { line, column: index - lineStart + 1 }
}

function lineTextAt(text: string, index: number): { lineText: string; column0: number } {
  const lineStart = text.lastIndexOf('\n', Math.max(0, index - 1)) + 1
  let lineEnd = text.indexOf('\n', index)
  if (lineEnd === -1) lineEnd = text.length
  return { lineText: text.slice(lineStart, lineEnd).replace(/\r$/, ''), column0: index - lineStart }
}

function snippetForLine(lineText: string, column0: number, length: number): { row: string; highlightStart: number; highlightLength: number } {
  let row = lineText
  let start = 0
  if (lineText.length > SNIPPET_MAX) {
    start = Math.max(0, Math.min(column0 - 55, lineText.length - SNIPPET_MAX))
    const end = Math.min(lineText.length, start + SNIPPET_MAX)
    row = `${start > 0 ? '…' : ''}${lineText.slice(start, end)}${end < lineText.length ? '…' : ''}`
  }
  const prefix = start > 0 ? 1 : 0
  const maxStart = Math.max(0, row.length - 1)
  const highlightStart = Math.max(0, Math.min(column0 - start + prefix, maxStart))
  const highlightLength = Math.max(1, Math.min(Math.max(1, length), Math.max(1, row.length - highlightStart)))
  return { row, highlightStart, highlightLength }
}

function issueAt(raw: string, index: number, length: number, found: string, shouldBe: string): JsonIssue {
  const { line, column } = positionAt(raw, index)
  const { lineText, column0 } = lineTextAt(raw, index)
  const snippet = snippetForLine(lineText, column0, length)
  return { line, column, row: snippet.row, highlightStart: snippet.highlightStart, highlightLength: snippet.highlightLength, found, shouldBe }
}

function editDistance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0] as number
    previous[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const temp = previous[j] as number
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      previous[j] = Math.min((previous[j] as number) + 1, (previous[j - 1] as number) + 1, diagonal + cost)
      diagonal = temp
    }
  }
  return previous[b.length] as number
}

function suggestForBareWord(word: string): string {
  const lower = word.toLowerCase()
  let best = ''
  let bestDistance = Number.POSITIVE_INFINITY
  for (const candidate of Object.keys(CANONICAL_LITERALS)) {
    const distance = editDistance(lower, candidate)
    if (distance < bestDistance) {
      bestDistance = distance
      best = candidate
    }
  }
  return bestDistance <= 2 ? (CANONICAL_LITERALS[best] as string) : `"${word}"`
}

function nextNonWhitespaceIndex(raw: string, from: number): number {
  let i = from
  while (i < raw.length && /\s/.test(raw[i] as string)) i += 1
  return i
}

function isTrailingComma(raw: string, commaIndex: number): boolean {
  let i = commaIndex + 1
  while (i < raw.length) {
    const ch = raw[i] as string
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '/' && raw[i + 1] === '/') {
      while (i < raw.length && raw[i] !== '\n') i += 1
      continue
    }
    if (ch === '/' && raw[i + 1] === '*') {
      i += 2
      while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i += 1
      i += 2
      continue
    }
    return ch === '}' || ch === ']'
  }
  return false
}

function shortenComment(comment: string): string {
  const collapsed = comment.replace(/\s+/g, ' ').trim()
  return collapsed.length > 60 ? `${collapsed.slice(0, 57)}…` : collapsed
}

export function analyzeJsonRepair(raw: string): RepairAnalysis {
  const out: string[] = []
  const fixes: JsonIssue[] = []
  const problems: JsonIssue[] = []
  let inString = false
  let i = raw.charCodeAt(0) === 0xfeff ? 1 : 0

  while (i < raw.length) {
    const ch = raw[i] as string

    if (inString) {
      if (ch === '\\') {
        out.push(ch)
        if (i + 1 < raw.length) out.push(raw[i + 1] as string)
        i += 2
        continue
      }
      if (ch === '"' || SMART_DOUBLE.has(ch)) {
        if (ch !== '"') fixes.push(issueAt(raw, i, 1, ch, '"'))
        inString = false
        out.push('"')
        i += 1
        continue
      }
      const code = ch.charCodeAt(0)
      if (code < 0x20) {
        if (ch === '\n') {
          fixes.push(issueAt(raw, i, 1, 'line break', '\\n'))
          out.push('\\n')
        } else if (ch === '\r') {
          fixes.push(issueAt(raw, i, 1, 'carriage return', '\\r'))
          out.push('\\r')
        } else if (ch === '\t') {
          fixes.push(issueAt(raw, i, 1, 'tab', '\\t'))
          out.push('\\t')
        } else {
          const label = `U+${code.toString(16).toUpperCase().padStart(4, '0')}`
          fixes.push(issueAt(raw, i, 1, label, '\\u' + code.toString(16).padStart(4, '0')))
          out.push('\\u' + code.toString(16).padStart(4, '0'))
        }
        i += 1
        continue
      }
      out.push(ch)
      i += 1
      continue
    }

    if (ch === '"' || SMART_DOUBLE.has(ch)) {
      if (ch !== '"') fixes.push(issueAt(raw, i, 1, ch, '"'))
      inString = true
      out.push('"')
      i += 1
      continue
    }
    if (SMART_SINGLE.has(ch)) {
      fixes.push(issueAt(raw, i, 1, ch, "'"))
      out.push("'")
      i += 1
      continue
    }
    if (ch === '\u200B' || ch === '\u200C' || ch === '\u200D' || ch === '\u2060') {
      fixes.push(issueAt(raw, i, 1, 'zero-width character', ''))
      i += 1
      continue
    }
    if (ODD_SPACES.has(ch)) {
      fixes.push(issueAt(raw, i, 1, 'non-breaking space', 'space'))
      out.push(' ')
      i += 1
      continue
    }

    if (ch === '/' && raw[i + 1] === '/') {
      const start = i
      while (i < raw.length && raw[i] !== '\n') i += 1
      fixes.push(issueAt(raw, start, i - start, shortenComment(raw.slice(start, i)), ''))
      continue
    }
    if (ch === '/' && raw[i + 1] === '*') {
      const start = i
      i += 2
      while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i += 1
      const end = Math.min(raw.length, i + 2)
      fixes.push(issueAt(raw, start, end - start, shortenComment(raw.slice(start, end)), ''))
      i = end
      out.push(' ')
      continue
    }

    if (ch === ',') {
      if (isTrailingComma(raw, i)) {
        fixes.push(issueAt(raw, i, 1, ',', ''))
        i += 1
        continue
      }
      out.push(ch)
      i += 1
      continue
    }

    if (/[A-Za-z_]/.test(ch)) {
      let end = i
      while (end < raw.length && /[A-Za-z0-9_]/.test(raw[end] as string)) end += 1
      const word = raw.slice(i, end)
      const lower = word.toLowerCase()
      const next = nextNonWhitespaceIndex(raw, end)

      if (raw[next] === ':') {
        fixes.push(issueAt(raw, i, end - i, word, `"${word}"`))
        out.push(`"${word}"`)
        i = end
        continue
      }

      const canonical = CANONICAL_LITERALS[lower]
      if (canonical) {
        if (word !== canonical) fixes.push(issueAt(raw, i, end - i, word, canonical))
        out.push(canonical)
        i = end
        continue
      }

      const literalFix = LITERAL_FIXES[lower]
      if (literalFix) {
        fixes.push(issueAt(raw, i, end - i, word, literalFix))
        out.push(literalFix)
        i = end
        continue
      }

      problems.push(issueAt(raw, i, end - i, word, suggestForBareWord(word)))
      out.push(word)
      i = end
      continue
    }

    out.push(ch)
    i += 1
  }

  return { text: out.join(''), fixes, problems }
}

export function repairJsonText(raw: string): string {
  return analyzeJsonRepair(raw).text
}

export function parseJsonWithRepair(raw: string): { value: unknown; repaired: boolean; fixes: JsonIssue[] } | null {
  try {
    return { value: JSON.parse(raw), repaired: false, fixes: [] }
  } catch {
    try {
      const analysis = analyzeJsonRepair(raw)
      const value: unknown = JSON.parse(analysis.text)
      return { value, repaired: analysis.fixes.length > 0, fixes: analysis.fixes }
    } catch {
      return null
    }
  }
}

export function locateJsonError(raw: string, error: unknown, problems: JsonIssue[] = []): JsonFailure {
  const message = error instanceof Error ? error.message : String(error)
  let line: number | null = null
  let column: number | null = null

  const lineColumnMatch = message.match(/line (\d+) column (\d+)/i)
  if (lineColumnMatch) {
    line = Number(lineColumnMatch[1])
    column = Number(lineColumnMatch[2])
  } else {
    const positionMatch = message.match(/position (\d+)/i)
    if (positionMatch) {
      const at = positionAt(raw, Number(positionMatch[1]))
      line = at.line
      column = at.column
    }
  }

  if (line === null || column === null) {
    const firstProblem = problems[0]
    if (firstProblem) {
      return { message, ...firstProblem }
    }
    line = 1
    column = 1
  }

  const nearProblem = problems.find(
    (problem) => problem.line === line && problem.column >= column - 2 && problem.column <= column + 2,
  )
  if (nearProblem) {
    return { message, ...nearProblem }
  }

  const { lineText, column0 } = lineTextAt(raw, lineOffset(raw, line, column))
  const safeColumn0 = Math.max(0, Math.min(column0, lineText.length))
  const rest = lineText.slice(safeColumn0)
  const tokenMatch = rest.match(/^[A-Za-z0-9_.'"-]+/)
  const token = tokenMatch?.[0] ?? rest[0] ?? ''
  const length = Math.max(1, token.length)
  const snippet = snippetForLine(lineText, safeColumn0, length)

  return {
    message,
    line,
    column,
    row: snippet.row,
    highlightStart: snippet.highlightStart,
    highlightLength: snippet.highlightLength,
    found: token || '(end of row)',
    shouldBe: '',
  }
}

function lineOffset(raw: string, line: number, column: number): number {
  let index = 0
  for (let current = 1; current < line && index < raw.length; current += 1) {
    const nextBreak = raw.indexOf('\n', index)
    if (nextBreak === -1) return raw.length
    index = nextBreak + 1
  }
  return Math.min(raw.length, index + Math.max(0, column - 1))
}
