export default function GamesLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5 animate-pulse">
      <div className="h-12 w-56 rounded-[12px] bg-[var(--bg-surface)]" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="h-72 rounded-[16px] bg-[var(--bg-surface)]" />
        <div className="h-72 rounded-[16px] bg-[var(--bg-surface)]" />
      </div>
    </div>
  )
}
