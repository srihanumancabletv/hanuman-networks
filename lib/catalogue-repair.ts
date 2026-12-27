/**
 * Best-effort cleanup for hand-edited catalogue JSON (e.g. the public gist).
 * Fixes common typing slips such as "flase", comments, trailing commas,
 * smart quotes and raw control characters inside strings. Callers still run
 * JSON.parse and schema validation afterwards, so invalid data is rejected.
 */

const LITERAL_FIXES: Record<string, string> = {
  flase: 'false',
  fasle: 'false',
  fales: 'false',
  flse: 'false',
  ture: 'true',
  treu: 'true',
  teur: 'true',
  nul: 'null',
  nulll: 'null',
}

const CANONICAL_LITERALS = new Set(['true', 'false', 'null'])

export function repairJsonText(raw: string): string {
  const text = raw
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")

  const out: string[] = []
  let inString = false

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] as string

    if (inString) {
      if (ch === '\\') {
        out.push(ch)
        if (i + 1 < text.length) {
          i += 1
          out.push(text[i] as string)
        }
        continue
      }
      if (ch === '"') {
        inString = false
        out.push(ch)
        continue
      }
      const code = ch.charCodeAt(0)
      if (code < 0x20) {
        if (ch === '\n') out.push('\\n')
        else if (ch === '\r') out.push('\\r')
        else if (ch === '\t') out.push('\\t')
        else out.push(`\\u${code.toString(16).padStart(4, '0')}`)
        continue
      }
      out.push(ch)
      continue
    }

    if (ch === '"') {
      inString = true
      out.push(ch)
      continue
    }

    if (ch === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1
      out.push('\n')
      continue
    }
    if (ch === '/' && text[i + 1] === '*') {
      i += 2
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1
      i += 1
      continue
    }

    if (ch === ',') {
      let next = i + 1
      while (next < text.length && /\s/.test(text[next] as string)) next += 1
      if (text[next] === '}' || text[next] === ']') continue
      out.push(ch)
      continue
    }

    if (/[A-Za-z_]/.test(ch)) {
      let end = i
      while (end < text.length && /[A-Za-z0-9_]/.test(text[end] as string)) end += 1
      const word = text.slice(i, end)
      const lower = word.toLowerCase()
      if (CANONICAL_LITERALS.has(lower)) out.push(lower)
      else out.push(LITERAL_FIXES[lower] ?? word)
      i = end - 1
      continue
    }

    out.push(ch)
  }

  return out.join('')
}

export function parseJsonWithRepair(raw: string): { value: unknown; repaired: boolean } | null {
  try {
    return { value: JSON.parse(raw), repaired: false }
  } catch {
    try {
      const repairedText = repairJsonText(raw)
      return { value: JSON.parse(repairedText), repaired: repairedText !== raw }
    } catch {
      return null
    }
  }
}
