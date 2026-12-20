export function focusDestination(element: HTMLElement | null) {
  if (!element) return
  element.focus({ preventScroll: true })
  const bounds = element.getBoundingClientRect()
  const viewport = window.visualViewport
  const top = viewport?.offsetTop ?? 0
  const bottom = top + (viewport?.height ?? window.innerHeight)
  const content = element.closest('.app-content')?.getBoundingClientRect()
  if (bounds.top < Math.max(top, content?.top ?? top) ||
      bounds.bottom > Math.min(bottom, content?.bottom ?? bottom)) {
    element.scrollIntoView({ block: 'start', inline: 'nearest' })
  }
}
