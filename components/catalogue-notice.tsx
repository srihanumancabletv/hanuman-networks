'use client'

import { useState } from 'react'
import { CircleAlert, TriangleAlert, X } from 'lucide-react'
import type { CatalogueNotice as CatalogueNoticeData } from '@/lib/catalogue'
import type { JsonIssue } from '@/lib/catalogue-repair'

type CatalogueNoticeProps = {
  notice: CatalogueNoticeData
}

const MAX_VISIBLE_ISSUES = 5

function RowSnippet({ issue }: { issue: JsonIssue }) {
  const before = issue.row.slice(0, issue.highlightStart)
  const marked = issue.row.slice(issue.highlightStart, issue.highlightStart + issue.highlightLength)
  const after = issue.row.slice(issue.highlightStart + issue.highlightLength)

  return (
    <code className="notice-code">
      {before}
      <mark>{marked}</mark>
      {after}
    </code>
  )
}

function IssueRow({ issue, showChange }: { issue: JsonIssue; showChange: boolean }) {
  return (
    <li className="notice-issue">
      <span className="notice-loc">
        Row {issue.line} · Col {issue.column}
      </span>
      {issue.row && <RowSnippet issue={issue} />}
      {showChange && (
        <span className="notice-change">
          <span className="notice-wrong">{issue.found}</span>
          <span aria-hidden="true">→</span>
          <span className="sr-only">should be</span>
          <span className="notice-right">{issue.shouldBe || 'remove'}</span>
        </span>
      )}
    </li>
  )
}

function friendlyErrorMessage(message: string): string {
  if (/is not valid JSON/i.test(message)) {
    return 'Invalid value — check the highlighted text. Strings need double quotes.'
  }
  return message.replace(/\s*in JSON.*$/i, '')
}

/** Shows gist typos the site auto-fixed, or the row that needs fixing when the gist is broken. */
export function CatalogueNotice({ notice }: CatalogueNoticeProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  const hasError = notice.kind !== 'repaired'
  const issues: JsonIssue[] =
    notice.kind === 'repaired'
      ? notice.fixes
      : notice.kind === 'syntax-error'
        ? [
            {
              line: notice.line,
              column: notice.column,
              row: notice.row,
              highlightStart: notice.highlightStart,
              highlightLength: notice.highlightLength,
              found: notice.found,
              shouldBe: notice.shouldBe,
            },
          ]
        : []
  const visibleIssues = issues.slice(0, MAX_VISIBLE_ISSUES)
  const hiddenCount = issues.length - visibleIssues.length

  const title =
    notice.kind === 'repaired'
      ? 'Gist typo auto-fixed'
      : notice.kind === 'syntax-error'
        ? 'Gist JSON error — showing last working plans'
        : 'Gist data rejected — showing last working plans'

  const description =
    notice.kind === 'repaired'
      ? 'Your Gist had a small mistake, so the site corrected it automatically and plans are still showing. Fix these rows in the Gist to clear this notice.'
      : notice.kind === 'syntax-error'
        ? `The site could not read your Gist. Fix row ${notice.line} in the Gist, then save.`
        : notice.message

  return (
    <aside
      className="catalogue-notice"
      data-kind={notice.kind}
      role={hasError ? 'alert' : 'status'}
      aria-labelledby="catalogue-notice-title"
      lang="en"
    >
      <span className="notice-mark" aria-hidden="true">
        {hasError ? <CircleAlert className="size-5" /> : <TriangleAlert className="size-5" />}
      </span>
      <div className="notice-body">
        <h2 className="notice-title" id="catalogue-notice-title">
          {title}
        </h2>
        <p className="notice-desc">{description}</p>
        {notice.kind === 'syntax-error' && (
          <p className="notice-error-msg">{friendlyErrorMessage(notice.message)}</p>
        )}
        {visibleIssues.length > 0 && (
          <ol className="notice-list">
            {visibleIssues.map((issue, index) => (
              <IssueRow
                key={`${issue.line}-${issue.column}-${index}`}
                issue={issue}
                showChange={notice.kind !== 'syntax-error' || issue.shouldBe !== ''}
              />
            ))}
          </ol>
        )}
        {hiddenCount > 0 && (
          <p className="notice-more">
            +{hiddenCount} more {hiddenCount === 1 ? 'fix' : 'fixes'} in the Gist.
          </p>
        )}
      </div>
      <button
        type="button"
        className="notice-close"
        aria-label="Dismiss Gist notice"
        onClick={() => setDismissed(true)}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  )
}
