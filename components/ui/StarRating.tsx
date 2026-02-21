export function StarRating({ rating, count }: { rating: number | null; count?: number }) {
  if (!rating) return null

  const fullStars = Math.floor(rating)
  const hasHalf = rating - fullStars >= 0.5

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex items-center" aria-label={`${rating} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={
              i < fullStars
                ? 'text-amber-500'
                : i === fullStars && hasHalf
                  ? 'text-amber-300'
                  : 'text-slate-200'
            }
          >
            ★
          </span>
        ))}
      </span>
      <span className="text-sm font-medium">{rating.toFixed(1)}</span>
      {typeof count === 'number' && (
        <span className="text-sm text-muted">({count})</span>
      )}
    </span>
  )
}
