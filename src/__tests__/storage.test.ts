import { describe, it, expect, vi, beforeEach } from 'vitest'
import { storage } from '../data/storage'

describe('storage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it.each(['saveSessions', 'allowExternalAI'] as const)('defaults %s on only for a missing key, not a read failure', key => {
    expect(storage.enabled(key)).toBe(true)
    storage.set(key, 'invalid')
    expect(storage.enabled(key)).toBe(false)
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(storage.enabled(key)).toBe(false)
  })

  describe('get', () => {
    it('returns value from localStorage', () => {
      const getItemSpy = vi.spyOn(window.localStorage, 'getItem').mockReturnValue('test-value')
      const result = storage.get('model')
      expect(result).toBe('test-value')
      expect(getItemSpy).toHaveBeenCalledWith('emot-id-model')
    })

    it('returns null when localStorage returns null', () => {
      vi.spyOn(window.localStorage, 'getItem').mockReturnValue(null)
      const result = storage.get('model')
      expect(result).toBe(null)
    })

    it('returns null and catches error when localStorage.getItem throws', () => {
      vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
        throw new Error('Storage disabled')
      })
      const result = storage.get('model')
      expect(result).toBe(null)
    })
  })

  describe('set', () => {
    it('sets value in localStorage', () => {
      const setItemSpy = vi.spyOn(window.localStorage, 'setItem')
      storage.set('model', 'new-model')
      expect(setItemSpy).toHaveBeenCalledWith('emot-id-model', 'new-model')
    })

    it('catches error when localStorage.setItem throws', () => {
      vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('Quota exceeded')
      })
      expect(() => storage.set('model', 'new-model')).not.toThrow()
    })
  })

  describe('isHintDismissed', () => {
    it('returns true if hint is set to "true"', () => {
      vi.spyOn(window.localStorage, 'getItem').mockReturnValue('true')
      const result = storage.isHintDismissed('test-model')
      expect(result).toBe(true)
      expect(window.localStorage.getItem).toHaveBeenCalledWith('emot-id-hint-test-model')
    })

    it('returns false if hint is not "true"', () => {
      vi.spyOn(window.localStorage, 'getItem').mockReturnValue('false')
      expect(storage.isHintDismissed('test-model')).toBe(false)
    })

    it('returns false and catches error when localStorage.getItem throws', () => {
      vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
        throw new Error('Storage disabled')
      })
      const result = storage.isHintDismissed('test-model')
      expect(result).toBe(false)
    })
  })

  describe('dismissHint', () => {
    it('sets hint to "true" in localStorage', () => {
      const setItemSpy = vi.spyOn(window.localStorage, 'setItem')
      storage.dismissHint('test-model')
      expect(setItemSpy).toHaveBeenCalledWith('emot-id-hint-test-model', 'true')
    })

    it('catches error when localStorage.setItem throws', () => {
      vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('Quota exceeded')
      })
      expect(() => storage.dismissHint('test-model')).not.toThrow()
    })
  })

  describe('KEYS contract', () => {
    it('all keys use the emot-id- prefix', () => {
      const values = Object.values(storage.KEYS) as string[]
      for (const key of values) {
        expect(key.startsWith('emot-id-')).toBe(true)
      }
    })

    it('no two keys resolve to the same storage value', () => {
      const values = Object.values(storage.KEYS) as string[]
      expect(new Set(values).size).toBe(values.length)
    })
  })

  describe('preferences', () => {
    it.each(['key', 'getItem'] as const)('omits the entire snapshot on a failed %s read and can retry', method => {
      storage.set('theme', 'dark')
      storage.set('saveSessions', 'false')
      vi.spyOn(localStorage, method).mockImplementationOnce(() => { throw new DOMException('Denied', 'SecurityError') })
      expect(storage.getPreferenceSnapshot()).toBeNull()
      expect(storage.getPreferenceSnapshot()).toMatchObject({ theme: 'dark', saveSessions: false })
    })

    it('does not silently drop dismissed hints when enumeration is interrupted', () => {
      storage.dismissHint('somatic')
      vi.spyOn(localStorage, 'key').mockReturnValueOnce(null)
      expect(storage.getPreferenceSnapshot()).toBeNull()
    })

    it('returns resolved defaults and stored values as a typed snapshot', () => {
      storage.set('language', 'ro')
      storage.set('allowExternalAI', 'false')
      storage.set('theme', 'dark')
      storage.dismissHint('somatic')

      expect(storage.getPreferenceSnapshot()).toEqual(expect.objectContaining({
        language: 'ro',
        saveSessions: true,
        allowExternalAI: false,
        theme: 'dark',
        dismissedHints: ['somatic'],
      }))
    })

    it('never removes or rewrites privacy choices, even temporarily', () => {
      storage.set('saveSessions', 'false')
      storage.set('allowExternalAI', 'false')
      const remove = vi.spyOn(localStorage, 'removeItem')
      const write = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('blocked') })
      storage.resetPreferences()
      for (const key of ['saveSessions', 'allowExternalAI'] as const) {
        expect(remove).not.toHaveBeenCalledWith(storage.KEYS[key])
        expect(storage.enabled(key)).toBe(false)
      }
      expect(write).not.toHaveBeenCalled()
    })

    it.each(['removeItem', 'key', 'getItem'] as const)('reports %s failure, continues cleanup and supports retry', method => {
      storage.set('theme', 'dark')
      storage.dismissHint('somatic')
      vi.spyOn(localStorage, method).mockImplementationOnce(() => { throw new Error('blocked') })
      expect(storage.resetPreferences()).toBe(false)
      expect(storage.get('theme')).toBeNull()
      expect(storage.resetPreferences()).toBe(true)
      expect(storage.isHintDismissed('somatic')).toBe(false)
    })

    it('detects a silently ignored removal', () => {
      storage.set('model', 'somatic')
      vi.spyOn(localStorage, 'removeItem').mockImplementationOnce(() => {})
      expect(storage.resetPreferences()).toBe(false)
    })

    it('removes active and legacy preference keys but preserves onboarding state', () => {
      storage.set('language', 'ro')
      storage.set('theme', 'dark')
      storage.set('onboarded', 'true')
      storage.dismissHint('somatic')
      window.localStorage.setItem('emot-id-sound-muted', 'true')
      window.localStorage.setItem('emot-id-daily-reminder-enabled', 'true')
      window.localStorage.setItem('emot-id-daily-reminder-last-sent-at', '42')
      window.localStorage.setItem('emot-id-simple-language', 'true')

      expect(storage.resetPreferences()).toBe(true)

      expect(storage.get('language')).toBeNull()
      expect(storage.get('theme')).toBeNull()
      expect(storage.get('onboarded')).toBe('true')
      expect(storage.isHintDismissed('somatic')).toBe(false)
      expect(window.localStorage.getItem('emot-id-sound-muted')).toBeNull()
      expect(window.localStorage.getItem('emot-id-daily-reminder-enabled')).toBeNull()
      expect(window.localStorage.getItem('emot-id-daily-reminder-last-sent-at')).toBeNull()
      expect(window.localStorage.getItem('emot-id-simple-language')).toBeNull()
    })
  })
})
