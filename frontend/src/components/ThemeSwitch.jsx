import { useState } from 'react'

/** Switches between dark and light, and remembers the choice. index.html applies it on load. */
function ThemeSwitch() {
  const [isLight, setIsLight] = useState(
    () => document.documentElement.dataset.theme === 'light',
  )

  function toggle() {
    const theme = isLight ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    setIsLight(!isLight)
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // The browser blocks storage, so the choice lasts until the page is reloaded.
    }
  }

  return (
    <button
      type="button"
      className="theme-switch"
      role="switch"
      aria-checked={isLight}
      aria-label="Light mode"
      onClick={toggle}
    >
      <span className="theme-switch-slot" />
      <span className="theme-switch-slot" />
      <span className="theme-switch-tile">
        <svg className="theme-switch-moon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13.4 9.9A5.9 5.9 0 1 1 6.1 2.6a4.8 4.8 0 0 0 7.3 7.3z" fill="currentColor" />
        </svg>
        <svg className="theme-switch-sun" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="3.6" fill="currentColor" />
          <path
            d="M8 1.4v1.4M8 13.2v1.4M1.4 8h1.4M13.2 8h1.4M3.3 3.3l1 1M11.7 11.7l1 1M3.3 12.7l1-1M11.7 4.3l1-1"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </button>
  )
}

export default ThemeSwitch
