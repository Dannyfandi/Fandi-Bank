export default function AdminEventsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-8 w-52 rounded-[10px] bg-[var(--bg-surface)]" />
        <div className="h-11 w-36 rounded-[12px] bg-[var(--bg-surface)]" />
      </div>
      <div className="space-y-3.5">
        <div className="surface-card h-36" />
        <div className="surface-card h-36" />
      </div>
    </div>
  )
}
