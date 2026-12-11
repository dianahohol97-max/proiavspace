'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { photoCount } from '../PortfolioAlbums'
import { Picture } from '../motion/Picture'
import { ratioOf, type CardAlbum, type CardSection, type Photo } from '../card/data'
import { balancedRows, rowCount } from './rows'
import s from './Stream.module.css'

const PotikLightbox = dynamic(() => import('./PotikLightbox'), { ssr: false })

export interface PotikPortfolioLabels {
  all: string
  /** «{n} фото» template. */
  photos: string
  locale?: string
  back: string
  openAlbum: string
  /** «Більше кадрів» under the grid. */
  more: string
  /** Title of the sheet with all the best frames. */
  bestTitle: string
  portfolio: string
}

const BEST_ID = 'best'

const HASH = '#album-'

/**
 * «Потік» portfolio: «Усі» is the photographer's best frames (at most 15);
 * every other tab is a section (Весілля, Love story, Хрещення…) shown as album
 * covers. An album opens as a full-screen sheet at #album-<id> — the link can
 * be shared, Back and Esc close it — with every frame of the shoot; a frame
 * opens full screen. Without JS the best frames are what shows.
 *
 * Hero direction links ([data-portfolio-tab]) switch the tab too.
 */
export function PotikPortfolio({
  best,
  onPage,
  sections,
  labels,
  fallbackAlt,
}: {
  best: Photo[]
  /** How many of the best frames the page shows; the rest open in a sheet. */
  onPage: number
  sections: CardSection[]
  labels: PotikPortfolioLabels
  fallbackAlt: string
}) {
  const [tab, setTab] = useState('')
  const [open, setOpen] = useState<CardAlbum | null>(null)
  const [frame, setFrame] = useState<number | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  // «Усі»: rows balanced to the grid's width (measured; 1160 px until then).
  const gridRef = useRef<HTMLDivElement>(null)
  const [gridW, setGridW] = useState(1160)
  useEffect(() => {
    const el = gridRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setGridW(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [tab])
  const shown = best.slice(0, onPage)
  const ratios = shown.map((p) => (p.width && p.height ? p.width / p.height : 0.8))
  const rows = balancedRows(ratios, rowCount(ratios, gridW, gridW < 600 ? 170 : 300))

  const albumById = useCallback(
    (id: string): CardAlbum | null => {
      if (id === BEST_ID && best.length > 0)
        return { id: BEST_ID, title: labels.bestTitle, section: labels.portfolio, cover: best[0], photos: best }
      for (const sec of sections) for (const a of sec.albums) if (a.id === id) return a
      return null
    },
    [sections, best, labels.bestTitle, labels.portfolio]
  )

  // The address is the source of truth: #album-<id> opens, anything else closes.
  useEffect(() => {
    const sync = () => {
      const h = decodeURIComponent(window.location.hash)
      const album = h.startsWith(HASH) ? albumById(h.slice(HASH.length)) : null
      setOpen(album)
      if (album && album.id !== BEST_ID) setTab(album.section)
      else setFrame(null)
    }
    sync()
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [albumById])

  // Direction links on the first screen pick the section.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('[data-portfolio-tab]')
      const value = link?.getAttribute('data-portfolio-tab')
      if (value && sections.some((x) => x.label === value)) setTab(value)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [sections])

  const openAlbum = (album: CardAlbum, from: HTMLElement) => {
    opener.current = from
    window.history.pushState({ potikAlbum: album.id }, '', `${HASH}${encodeURIComponent(album.id)}`)
    setOpen(album)
  }

  const closeAlbum = useCallback(() => {
    if ((window.history.state as { potikAlbum?: string } | null)?.potikAlbum) window.history.back()
    else {
      // Opened from a shared link: there is no page of ours to go back to.
      window.history.replaceState(null, '', '#portfolio')
      setOpen(null)
    }
  }, [])

  useEffect(() => {
    if (!open) {
      opener.current?.focus({ preventScroll: true })
      return
    }
    closeBtn.current?.focus({ preventScroll: true })
    // Everything but the sheet goes inert: Tab and screen readers stay inside.
    const inerted: Element[] = []
    for (let el: Element | null = sheetRef.current; el && el.parentElement; el = el.parentElement) {
      for (const sib of Array.from(el.parentElement.children)) {
        if (sib !== el && !sib.hasAttribute('inert')) {
          sib.setAttribute('inert', '')
          inerted.push(sib)
        }
      }
      if (el.parentElement === document.body) break
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && frame === null) closeAlbum()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      for (const el of inerted) el.removeAttribute('inert')
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, frame, closeAlbum])

  const section = sections.find((x) => x.label === tab)
  const meta = (a: CardAlbum) => [a.date, a.place].filter(Boolean).join(' · ')

  return (
    <>
      {sections.length > 1 && (
        <div className={s.tabs} role="group" aria-controls="stream-grid">
          {[{ label: '', text: labels.all }, ...sections.map((x) => ({ label: x.label, text: x.label }))].map((t) => (
            <button
              key={t.label || '_all'}
              type="button"
              aria-pressed={tab === t.label}
              className={`${s.tab} ${tab === t.label ? s.tabOn : ''}`}
              onClick={() => setTab(t.label)}
            >
              {t.text}
            </button>
          ))}
        </div>
      )}

      <div id="stream-grid">
        {!section && (
          <div className={s.grid} ref={gridRef}>
            {rows.map((row, ri) => (
              <div key={ri} className={s.gridRow}>
                {row.map((idx) => {
                  const p = shown[idx]
                  const album = albumById(p.album?.id || `s-${p.category ?? ''}`)
                  const w = ratios[idx]
                  const label = album?.title || p.caption || p.category || fallbackAlt
                  return (
                    <figure
                      key={p.id}
                      className={s.shot}
                      data-cat={p.category ?? ''}
                      style={{ '--w': w.toFixed(3) } as React.CSSProperties}
                    >
                      <button
                        type="button"
                        className={s.shotOpen}
                        aria-label={album ? `${labels.openAlbum}: ${label}` : label}
                        disabled={!album}
                        onClick={(e) => album && openAlbum(album, e.currentTarget)}
                      >
                        <span className={s.shotImg}>
                          <Picture
                            src={p.previewUrl}
                            srcSet={p.srcSet}
                            avifSrcSet={p.avifSrcSet}
                            alt={p.caption || label}
                            sizes="(max-width: 760px) 60vw, 34vw"
                          />
                        </span>
                        <span className={s.shotHover} aria-hidden="true">
                          <span>{label}</span>
                          {p.category && <span className={s.captionCat}>{p.category}</span>}
                        </span>
                      </button>
                    </figure>
                  )
                })}
              </div>
            ))}
          </div>
        )}
        {!section && best.length > onPage && (
          <div className={s.moreRow}>
            <button
              type="button"
              className={s.btnLine}
              onClick={(e) => {
                const all = albumById(BEST_ID)
                if (all) openAlbum(all, e.currentTarget)
              }}
            >
              {labels.more}
              <span className={s.moreCount}>{best.length}</span>
            </button>
          </div>
        )}
        {section && (
          <div className={s.albums} data-count={Math.min(section.albums.length, 3)}>
            {section.albums.map((a) => (
              <figure key={a.id} className={s.albumCard} data-cat={a.section}>
                <button
                  type="button"
                  className={s.albumOpen}
                  aria-label={`${labels.openAlbum}: ${a.title}`}
                  onClick={(e) => openAlbum(a, e.currentTarget)}
                >
                  <span className={s.albumCover}>
                    <Picture
                      src={a.cover.previewUrl}
                      srcSet={a.cover.srcSet}
                      alt={a.title}
                      sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 31vw"
                    />
                  </span>
                </button>
                <figcaption className={s.albumText}>
                  <span className={s.albumTitle}>{a.title}</span>
                  <span className={s.albumMeta}>
                    {[meta(a), photoCount(a.photos.length, labels)].filter(Boolean).join(' · ')}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {open && (
        <div ref={sheetRef} className={s.sheet} role="dialog" aria-modal="true" aria-labelledby="potik-album-title">
          <div className={s.sheetBar}>
            <button ref={closeBtn} type="button" className={s.btnLine} onClick={closeAlbum}>
              <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} />
              {labels.back}
            </button>
            <span className={s.sheetCount}>{photoCount(open.photos.length, labels)}</span>
          </div>
          <div className={s.sheetBody}>
            <header className={s.sheetHead}>
              <span className={s.label}>{open.section}</span>
              <h2 id="potik-album-title" className={s.sheetTitle}>
                {open.title}
              </h2>
              {meta(open) && <p className={s.sheetMeta}>{meta(open)}</p>}
            </header>
            <div className={s.sheetGrid}>
              {open.photos.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className={s.sheetShot}
                  style={{ '--r': ratioOf(p) } as React.CSSProperties}
                  aria-label={p.caption || open.title}
                  onClick={() => setFrame(i)}
                >
                  <Picture
                    src={p.previewUrl}
                    srcSet={p.srcSet}
                    alt={p.caption || open.title}
                    sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 31vw"
                  />
                </button>
              ))}
            </div>
          </div>
          {frame !== null && <PotikLightbox photos={open.photos} index={frame} onClose={() => setFrame(null)} />}
        </div>
      )}
    </>
  )
}
