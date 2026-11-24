import EmptyState from './EmptyState'

function ErrorState({ error, onRetry }) {
  const unreachable = error?.status === 0

  return (
    <EmptyState
      emoji={unreachable ? '🔌' : '🥀'}
      title={unreachable ? "Can't reach the server" : 'Something went wrong'}
      text={error?.message ?? 'Please try again in a moment.'}
      actionLabel="Try again"
      onAction={onRetry}
    />
  )
}

export default ErrorState