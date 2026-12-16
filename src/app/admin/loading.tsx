export default function AdminOverviewLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card p-6 h-48" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
      </div>
      <div className="surface-card h-64" />
    </div>
  )
}
