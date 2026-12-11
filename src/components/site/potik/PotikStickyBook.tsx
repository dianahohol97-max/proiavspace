'use client'

import { useEffect, useState } from 'react'

/**
 * Phones only (CSS): a slim bar at the bottom with «Забронювати дату» and the
 * starting price. It shows once the first screen (with its own button) has
 * scrolled away, and hides again while the dates or the form are on screen,
 * so it never covers the thing it points to.
 */
export function PotikStickyBook({
  href,
  label,
  note,
  className,
  noteClassName,
  btnClassName,
}: {
  href: string
  label: string
  note?: string
  className: string
  noteClassName: string
  btnClassName: string
}) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('top')
    const targets = ['dates', 'booking', 'contact'].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    if (!hero || typeof IntersectionObserver === 'undefined') return
    const seen = new Map<Element, boolean>()
    const update = () => {
      const heroOn = seen.get(hero) ?? true
      const targetOn = targets.some((t) => seen.get(t))
      setShow(!heroOn && !targetOn)
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting)
      update()
    })
    io.observe(hero)
    targets.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [])

  return (
    <div className={className} data-show={show ? '' : undefined} aria-hidden={show ? undefined : true}>
      {note && <span className={noteClassName}>{note}</span>}
      <a href={href} className={btnClassName} tabIndex={show ? undefined : -1}>
        {label}
      </a>
    </div>
  )
}
