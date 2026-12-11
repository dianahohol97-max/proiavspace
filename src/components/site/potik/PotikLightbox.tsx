'use client'

import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'
import type { Photo } from '../card/data'

/** Full-screen view of one album frame; arrows and swipe walk the album. */
export default function PotikLightbox({
  photos,
  index,
  onClose,
}: {
  photos: Photo[]
  index: number
  onClose: () => void
}) {
  return (
    <Lightbox
      open
      close={onClose}
      index={index}
      slides={photos.map((p) => ({
        src: p.previewUrl,
        alt: p.caption ?? '',
        width: p.width ?? undefined,
        height: p.height ?? undefined,
        srcSet: p.srcSet
          ? p.srcSet.split(',').map((c) => {
              const [src, w] = c.trim().split(/\s+/)
              const width = parseInt(w, 10)
              return { src, width, height: p.width && p.height ? Math.round((width * p.height) / p.width) : width }
            })
          : undefined,
      }))}
      controller={{ closeOnBackdropClick: true }}
      styles={{ container: { backgroundColor: 'rgba(20, 19, 17, 0.96)' } }}
    />
  )
}
