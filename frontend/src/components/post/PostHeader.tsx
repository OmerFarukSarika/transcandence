import { useNavigate } from 'react-router-dom'

interface PostHeaderProps {
  title?: string
}

export default function PostHeader({ title = 'Gönderi' }: PostHeaderProps) {
  const navigate = useNavigate()

  return (
    <div
      className="sticky top-0 z-20 flex items-center gap-4 backdrop-blur-xl border-b border-[var(--color-border-glow)] bg-[var(--color-base)]/80 px-4 py-3 sm:px-6 sm:py-4 cursor-pointer"
      onClick={() => navigate(-1)}
    >
      <button className="rounded-full p-2 hover:bg-[var(--color-surface-hover)] transition-colors">
        <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
      </button>
      <h1 className="text-xl font-bold text-white">{title}</h1>
    </div>
  )
}
