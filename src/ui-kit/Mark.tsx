// The logo mark. A plain <img>, so it works anywhere and scales by prop.
//
// Copy logo.png into your project's public/ (or wherever your static assets are
// served from) and point `src` at it. Default assumes /logo.png at the web root.

export function Mark({
  size = 26,
  src = '/logo.png',
  alt = '',
  className,
}: {
  size?: number
  src?: string
  alt?: string
  className?: string
}) {
  return (
    <img
      src={src}
      width={size}
      height={size}
      className={className}
      alt={alt}
      draggable={false}
    />
  )
}
