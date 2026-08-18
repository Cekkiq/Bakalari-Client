export default function WindowControls(): React.JSX.Element {
  return (
    <div className="window-controls">
      <div className="control-buttons">
        <button
          className="control-btn"
          onClick={() => window.api.minimize()}
          title="Minimalizovat"
          aria-label="Minimalizovat"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M1 5h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>
        <button
          className="control-btn"
          onClick={() => window.api.maximize()}
          title="Maximalizovat"
          aria-label="Maximalizovat"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <rect
              x="1.25"
              y="1.25"
              width="7.5"
              height="7.5"
              rx="0.6"
              stroke="currentColor"
              fill="none"
            />
          </svg>
        </button>
        <button
          className="control-btn close"
          onClick={() => window.api.close()}
          title="Zavřít"
          aria-label="Zavřít"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path
              d="M2 2l6 6M8 2L2 8"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
