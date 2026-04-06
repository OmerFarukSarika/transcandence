export default function SkeletonPostCard() {
  return (
    <div className="group border-b border-[var(--color-border-glow)] p-4 sm:p-5 bg-[var(--color-surface)]/10 animate-pulse">
      <div className="flex gap-3 sm:gap-4">
        {/* Avatar Skeleton */}
        <div className="flex-shrink-0">
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-slate-800/80"></div>
        </div>
        
        <div className="flex-1 min-w-0">
          {/* Header Skeleton */}
          <div className="flex items-center gap-3 mb-3 mt-1">
            <div className="h-4 bg-slate-700/80 rounded-md w-28"></div>
            <div className="h-3 bg-slate-800 rounded-md w-20 hidden sm:block"></div>
            <div className="h-3 bg-slate-800 rounded-md w-12 ml-auto"></div>
          </div>
          
          {/* Content Skeleton */}
          <div className="space-y-2.5 mt-2">
            <div className="h-3.5 bg-slate-700/60 rounded-md w-[95%]"></div>
            <div className="h-3.5 bg-slate-700/60 rounded-md w-[85%]"></div>
            <div className="h-3.5 bg-slate-700/60 rounded-md w-[65%]"></div>
          </div>
          
          {/* Action Buttons Skeleton */}
          <div className="mt-5 flex flex-1 w-full justify-between max-w-md pr-4 sm:pr-8">
             <div className="h-4 w-10 bg-slate-800 rounded-md"></div>
             <div className="h-4 w-10 bg-slate-800 rounded-md"></div>
             <div className="h-4 w-10 bg-slate-800 rounded-md"></div>
             <div className="h-4 w-10 bg-slate-800 rounded-md"></div>
          </div>
        </div>
      </div>
    </div>
  )
}
