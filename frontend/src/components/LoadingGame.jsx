/** Shown until the game loads. `error` is set if it can't be, and `onRetry` if trying again may help. */
function LoadingGame({ error, onRetry }) {
  return (
    <main className="panel game">
      <p className={error ? 'message' : 'message loading'} role="status">
        {error || 'Loading your game…'}
      </p>
      {error && (
        <div className="load-actions">
          {onRetry && (
            <button type="button" className="button button-primary" onClick={onRetry}>
              Try again
            </button>
          )}
          <a className={onRetry ? 'button' : 'button button-primary'} href="#/">
            Home
          </a>
        </div>
      )}
    </main>
  )
}

export default LoadingGame
