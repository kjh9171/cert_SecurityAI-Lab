const severityColors = {
  critical: 'bg-red-500 text-white',
  high: 'bg-orange-500 text-white',
  medium: 'bg-yellow-500 text-white',
  low: 'bg-green-500 text-white',
  neutral: 'bg-gray-500 text-white',
}

export function Badge({ severity, children }: { severity: keyof typeof severityColors; children: React.ReactNode }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${severityColors[severity]}`}>
      {children}
    </span>
  )
}
