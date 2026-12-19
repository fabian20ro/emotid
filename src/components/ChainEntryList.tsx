import { memo } from 'react'
import type { Language } from '../context/language-bootstrap'
import type { ChainAnalysisEntry } from '../data/types'

interface ChainEntryListProps {
  entries: ChainAnalysisEntry[]
  onSelect: (id: string) => void
  language: Language
  start: number
  readEntry: string
}

export const ChainEntryList = memo(function ChainEntryList({ entries, onSelect, language, start, readEntry }: ChainEntryListProps) {
  const format = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' })

  return <div className="guided-recent-list">
    {entries.map((entry, index) => (
      <button type="button" key={entry.id} data-entry-id={entry.id} onClick={() => onSelect(entry.id)}>
        <strong>{readEntry} {start + index + 1}</strong>{' '}
        <small>{format.format(entry.timestamp)}</small>
      </button>
    ))}
  </div>
})
