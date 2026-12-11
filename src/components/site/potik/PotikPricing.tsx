import { Check } from 'lucide-react'
import { PackCta } from '../tysha/PackCta'
import s from './Stream.module.css'

export interface PotikPack {
  name: string
  price: string
  includes: string[]
  featured?: boolean
  unit?: 'session' | 'hour'
}

/** «від 2 000 ₴ / год» → small «від», large «2 000 ₴», small «/ год». */
export function splitPrice(price: string, perHour?: string): { before: string; main: string; after: string } {
  const [head, ...rest] = price.split(' / ')
  const match = head.match(/^(\D*?)(\d.*)$/)
  return {
    before: match ? match[1].trim() : '',
    main: match ? match[2] : head,
    after: rest.length ? `/ ${rest.join(' / ')}` : (perHour ?? ''),
  }
}

/**
 * «Потік» packages: as many as the photographer has (one to six), in an even
 * row centred under the heading. A price per session or per hour («/ год» in
 * the page language); «Найчастіше обирають» only on the package the
 * photographer marked, nothing is marked by default.
 */
export function PotikPricing({
  packs,
  bookHref,
  popularLabel,
  chooseLabel,
  perHourLabel,
  regionLabel,
}: {
  packs: PotikPack[]
  bookHref: string
  popularLabel: string
  chooseLabel: string
  perHourLabel: string
  /** Name of the swipe row on phones (it scrolls, so it takes focus). */
  regionLabel: string
}) {
  return (
    <div className={s.tiers} role="region" aria-label={regionLabel} tabIndex={0} style={{ '--n': Math.min(packs.length, 4) } as React.CSSProperties}>
      {packs.map((pack) => {
        const price = pack.price ? splitPrice(pack.price, pack.unit === 'hour' ? perHourLabel : undefined) : null
        return (
          <article
            key={pack.name}
            className={`${s.tier} ${pack.featured ? s.tierPopular : ''}`}
            data-pack={pack.name}
            data-popular={pack.featured ? '' : undefined}
          >
            {pack.featured && <p className={s.tierBadge}>{popularLabel}</p>}
            <h3 className={s.tierName}>{pack.name}</h3>
            {price && (
              <p className={s.tierPrice}>
                {price.before && <span className={s.tierPriceSmall}>{price.before}</span>}
                <span className={s.tierPriceMain}>{price.main}</span>
                {price.after && <span className={s.tierPriceSmall}>{price.after}</span>}
              </p>
            )}
            {pack.includes.length > 0 && (
              <ul className={s.tierList}>
                {pack.includes.map((line) => (
                  <li key={line}>
                    <Check aria-hidden="true" size={16} strokeWidth={1.5} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}
            <PackCta pack={pack.name} href={bookHref} className={pack.featured ? s.btn : s.btnLine}>
              {chooseLabel}
            </PackCta>
          </article>
        )
      })}
    </div>
  )
}
