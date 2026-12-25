interface FleetImageProps {
  src: string
  alt: string
  loading?: 'lazy' | 'eager'
  className?: string
  imgClassName?: string
  ambientBackdrop?: boolean
}

/**
 * Displays any vehicle image regardless of natural dimensions or aspect ratio
 * without cropping or stretching, framed with a subtle ambient blurred backdrop.
 */
export function FleetImage({
  src,
  alt,
  loading = 'lazy',
  className = '',
  imgClassName = '',
  ambientBackdrop = true,
}: FleetImageProps) {
  return (
    <div className={`relative overflow-hidden bg-rd-surface-low ${className}`}>
      {ambientBackdrop && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading={loading}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={loading}
        className={`relative z-10 h-full w-full object-contain object-center ${imgClassName}`}
      />
    </div>
  )
}
