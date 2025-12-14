import './WindowControls.css'

export default function WindowControls(): React.JSX.Element {
  const handleMinimize = (): void => {
    window.api.minimize()
  }

  const handleMaximize = (): void => {
    window.api.maximize()
  }

  const handleClose = (): void => {
    window.api.close()
  }

  return (
    <div className="window-controls">
      <div className="window-drag-region"></div>
      <div className="control-buttons">
        <button className="control-btn minimize" onClick={handleMinimize} title="Minimize">
          <svg width="10" height="1" viewBox="0 0 10 1">
             <rect width="10" height="1" fill="currentColor"/>
          </svg>
        </button>
        <button className="control-btn maximize" onClick={handleMaximize} title="Maximize">
          <svg width="10" height="10" viewBox="0 0 10 10">
             <rect width="9" height="9" x="0.5" y="0.5" stroke="currentColor" fill="none" strokeWidth="1"/>
          </svg>
        </button>
        <button className="control-btn close" onClick={handleClose} title="Close">
          <svg width="10" height="10" viewBox="0 0 10 10">
             <path d="M1,1 L9,9 M9,1 L1,9" stroke="currentColor" strokeWidth="1.2"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
