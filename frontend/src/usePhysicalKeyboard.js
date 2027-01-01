import { useEffect, useEffectEvent } from 'react'

/** Calls `onKey` with 'Enter', 'Backspace' or a lowercase letter when that key is pressed. */
export function usePhysicalKeyboard(onKey) {
  const handleKeyDown = useEffectEvent((event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Enter') {
      // Enter on a focused button or link should press it, not submit the guess.
      if (event.repeat || event.target.closest?.('a, button')) return
      onKey('Enter')
    } else if (event.key === 'Backspace') {
      onKey('Backspace')
    } else if (/^[a-z]$/i.test(event.key)) {
      onKey(event.key.toLowerCase())
    }
  })

  useEffect(() => {
    const listener = (event) => handleKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}
