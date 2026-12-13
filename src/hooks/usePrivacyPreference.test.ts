import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { storage } from '../data/storage'
import { usePrivacyPreference } from './usePrivacyPreference'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it.each(['saveSessions', 'allowExternalAI'] as const)('retains a failed %s opt-out until verified', key => {
  const { result } = renderHook(() => usePrivacyPreference(key))
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw new DOMException('Denied', 'SecurityError') })
  act(() => result.current[1](false))
  act(() => window.dispatchEvent(new Event('focus')))
  expect(result.current[0]).toBe(false)
  expect(result.current[2]).toBe(false)
  expect(storage.enabled(key)).toBe(true)
  storage.set(key, 'false')
  act(() => window.dispatchEvent(new Event('storage')))
  expect(result.current[2]).toBeUndefined()
  storage.set(key, 'true')
  act(() => window.dispatchEvent(new Event('pageshow')))
  expect(result.current[0]).toBe(true)
})

it('does not announce success when the browser silently drops a write', () => {
  storage.set('saveSessions', 'false')
  const { result } = renderHook(() => usePrivacyPreference('saveSessions'))
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {})
  act(() => result.current[1](true))
  expect(result.current[0]).toBe(false)
  expect(result.current[2]).toBe(true)
  act(() => result.current[1](true))
  expect(result.current[0]).toBe(true)
  expect(result.current[2]).toBeUndefined()
})
