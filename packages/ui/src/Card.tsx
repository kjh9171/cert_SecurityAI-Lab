export function Card({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div className={`bg-white rounded-xl p-6 shadow-sm ${onClick ? 'cursor-pointer hover:shadow-md transition' : ''} ${className}`} onClick={onClick}>
      {children}
    </div>
  )
}
