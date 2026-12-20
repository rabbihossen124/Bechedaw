export function ListingCardSkeleton() {
  return (
    <div className="flex h-full flex-col border border-border bg-surface">
      <div className="aspect-[4/3] w-full animate-pulse bg-surface-gray" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between">
          <div className="h-3 w-16 animate-pulse bg-surface-gray" />
          <div className="h-3 w-20 animate-pulse bg-surface-gray" />
        </div>
        <div className="mt-3 h-4 w-3/4 animate-pulse bg-surface-gray" />
        <div className="mt-2 h-3 w-full animate-pulse bg-surface-gray" />
        <div className="mt-1.5 h-3 w-2/3 animate-pulse bg-surface-gray" />
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-border pt-3">
            <div className="h-5 w-20 animate-pulse bg-surface-gray" />
            <div className="h-3 w-16 animate-pulse bg-surface-gray" />
          </div>
        </div>
      </div>
    </div>
  );
}
