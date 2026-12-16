export default function AdminInboxLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-[10px] bg-[var(--bg-surface)]" />
        <div className="h-4 w-96 rounded-[8px] bg-[var(--bg-surface)]" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
        <div className="surface-card h-12" />
      </div>
      <div className="surface-card h-[480px]" />
    </div>
  )
}
