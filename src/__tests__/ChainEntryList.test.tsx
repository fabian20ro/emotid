import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChainEntryList } from '../components/ChainEntryList'
import type { ChainReflectionEntry } from '../data/types'

const entry: ChainReflectionEntry = { id: 'first', timestamp: Date.UTC(2026, 10, 8, 12), version: 2,
  situation: 'Saved moment', noticed: 'Observation', response: '', outcome: '' }

describe('saved reflection list', () => {
  it('refreshes records and selection callbacks without retaining deleted rows', async () => {
    const firstSelect = vi.fn()
    const nextSelect = vi.fn()
    const props = { language: 'en', start: 0, readEntry: 'Read exercise' } as const
    const second = { ...entry, id: 'second', situation: 'New moment', outcome: 'Changed outcome' }
    const view = render(<ChainEntryList {...props} entries={[entry, second]} onSelect={firstSelect} />)
    expect(screen.getByRole('button', { name: /^Read exercise 2 / })).toBeVisible()
    await userEvent.setup().click(screen.getByRole('button', { name: /^Read exercise 1 / }))
    expect(firstSelect).toHaveBeenCalledWith('first')
    view.rerender(<ChainEntryList {...props} entries={[second]} onSelect={nextSelect} />)
    const updated = screen.getByRole('button')
    expect(updated).toHaveAccessibleName(/^Read exercise 1 /)
    expect(updated).not.toHaveTextContent(/moment|Changed outcome/)
    await userEvent.setup().click(updated)
    expect(nextSelect).toHaveBeenCalledWith('second')
    expect(firstSelect).toHaveBeenCalledTimes(1)
  })

  it('reformats the same entries when language changes', () => {
    const entries = [entry]
    const onSelect = vi.fn()
    const view = render(<ChainEntryList entries={entries} start={20} language="en" readEntry="Read exercise" onSelect={onSelect} />)
    const options = { dateStyle: 'medium', timeStyle: 'short' } as const
    expect(screen.getByRole('button')).toHaveAccessibleName('Read exercise 21 ' + new Date(entry.timestamp).toLocaleString('en', options))
    view.rerender(<ChainEntryList entries={entries} start={20} language="ro" readEntry="Citește exercițiul" onSelect={onSelect} />)
    expect(screen.getByRole('button')).toHaveAccessibleName('Citește exercițiul 21 ' + new Date(entry.timestamp).toLocaleString('ro', options))
  })
})
