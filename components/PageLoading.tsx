export function PageLoading() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 rounded bg-line" />
      <div className="h-3 w-80 rounded bg-line" />
      <div className="card h-64" />
    </div>
  );
}
