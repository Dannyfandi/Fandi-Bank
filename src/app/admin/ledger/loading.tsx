export default function AdminLedgerLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-[10px] bg-[var(--bg-surface)]" />
        <div className="h-4 w-80 rounded-[8px] bg-[var(--bg-surface)]" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div className="surface-card h-36" />
        <div className="surface-card h-36" />
        <div className="surface-card h-36" />
      </div>
    </div>
  )
}
