import './LoadingScreen.css'

interface LoadingScreenProps {
  message?: string
}

export default function LoadingScreen({ message }: LoadingScreenProps): React.JSX.Element {
  return (
    <div className="loading-screen">
      <div className="spinner"></div>
      {message && <p className="loading-message">{message}</p>}
    </div>
  )
}
