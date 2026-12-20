import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusDestination } from '../utils/focusDestination'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('focusDestination', () => {
  it('reveals a row clipped by the content edge above the tab bar', () => {
    const content = document.createElement('main')
    content.className = 'app-content'
    const row = document.createElement('button')
    content.append(row)
    content.getBoundingClientRect = () => new DOMRect(0, 60, 320, 440)
    row.getBoundingClientRect = () => new DOMRect(0, 450, 320, 90)
    row.scrollIntoView = vi.fn()
    vi.stubGlobal('visualViewport', { offsetTop: 0, height: 568 })
    focusDestination(row)
    expect(row.scrollIntoView).toHaveBeenCalledOnce()
  })

  it('focuses without scrolling when the destination is inside the visual viewport', () => {
    vi.stubGlobal('visualViewport', { offsetTop: 20, height: 500 })
    const element = document.createElement('button')
    element.focus = vi.fn()
    element.getBoundingClientRect = () => new DOMRect(0, 100, 320, 50)
    element.scrollIntoView = vi.fn()

    focusDestination(element)

    expect(element.focus).toHaveBeenCalledWith({ preventScroll: true })
    expect(element.scrollIntoView).not.toHaveBeenCalled()
  })

  it('reveals a focused destination clipped by Safari page zoom', () => {
    vi.stubGlobal('visualViewport', { offsetTop: 0, height: 137 })
    const element = document.createElement('button')
    element.getBoundingClientRect = () => new DOMRect(0, 174, 320, 90)
    element.scrollIntoView = vi.fn()

    focusDestination(element)

    expect(element.scrollIntoView).toHaveBeenCalledWith({ block: 'start', inline: 'nearest' })
  })
})
