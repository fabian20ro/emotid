import { act, renderHook } from '@testing-library/react'
import { expect, it } from 'vitest'
import { usePrivateDisclosure } from '../hooks/usePrivateDisclosure'

it('requires explicit disclosure after pagehide, not after blur or a visible transition', () => {
  const { result } = renderHook(() => usePrivateDisclosure(true))
  act(() => {
    window.dispatchEvent(new Event('blur'))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(result.current[0]).toBe(true)
  act(() => {
    window.dispatchEvent(new Event('pagehide'))
    expect(result.current[0]).toBe(false)
    window.dispatchEvent(new Event('pageshow'))
  })
  expect(result.current[0]).toBe(false)
  act(() => result.current[1](true))
  expect(result.current[0]).toBe(true)
})

it('does not mask the first journal visit after backgrounding another screen', () => {
  const { result, rerender } = renderHook(active => usePrivateDisclosure(true, active), { initialProps: false })
  act(() => { window.dispatchEvent(new Event('pagehide')) })
  rerender(true)
  expect(result.current[0]).toBe(true)
})
