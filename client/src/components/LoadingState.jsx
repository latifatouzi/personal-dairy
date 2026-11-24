function LoadingState({ text = 'Turning the pages... 🌸' }) {
  return (
    <p className="loading-state" role="status">
      {text}
    </p>
  )
}

export default LoadingState