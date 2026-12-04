export default function AdminDashboardLoading() {
  return (
    <div
      aria-hidden="true"
      className="flex min-h-screen flex-col bg-ivory lg:flex-row"
    >
      <div className="bg-graphite px-4 py-6 lg:w-64 lg:shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-stone bg-white px-4 py-4 sm:px-6" />
        <div className="grid flex-1 grid-cols-1 content-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="h-32 animate-pulse rounded-md bg-stone motion-reduce:animate-none" />
          <div className="h-32 animate-pulse rounded-md bg-stone motion-reduce:animate-none" />
          <div className="h-32 animate-pulse rounded-md bg-stone motion-reduce:animate-none" />
          <div className="h-32 animate-pulse rounded-md bg-stone motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
