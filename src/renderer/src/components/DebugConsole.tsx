import { useDebug } from '../context/DebugContext'
import './DebugConsole.css'

export default function DebugConsole(): React.JSX.Element | null {
  const { logs, isVisible, toggleDebug, clearLogs } = useDebug()

  return (
    <>
      <div className="debug-controls-global">
        {!isVisible && (
          <button className="debug-toggle-btn" onClick={toggleDebug}>
            Debug
          </button>
        )}
      </div>

      {isVisible && (
        <div className="debug-panel-global">
          <div className="debug-header">
            <h3>Debug Console</h3>
            <div className="debug-actions">
                <button className="debug-action-btn" onClick={clearLogs}>Clear</button>
                <button className="debug-close-btn" onClick={toggleDebug}>✕</button>
            </div>
          </div>
          <div className="debug-content">
            {logs.length === 0 ? (
              <div className="debug-entry">No logs yet...</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="debug-entry">{log}</div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  )
}
