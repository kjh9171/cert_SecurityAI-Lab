export function EmptyState({ title, description, action, actionLabel }: { title: string; description: string; action?: () => void; actionLabel?: string }) {
  return (
    <div className="text-center py-12">
      <p className="text-lg font-medium text-gray-600">{title}</p>
      <p className="text-sm text-gray-400 mt-1">{description}</p>
      {action && actionLabel && (
        <button onClick={action} className="mt-4 px-6 py-2 bg-cyan-500 text-white rounded-lg font-medium hover:bg-cyan-400 transition">
          {actionLabel}
        </button>
      )}
    </div>
  )
}
