'use client'

import { m } from 'motion/react'
import { Check, Star } from 'lucide-react'
import { useStill } from '../motion/useStill'
import { PackCta } from '../tysha/PackCta'
import s from './Stream.module.css'

export interface PotikPack {
  name: string
  price: string
  includes: string[]
  featured?: boolean
}

/** «від 2 000 ₴ / год» → small «від», large «2 000 ₴», small «/ год». */
function splitPrice(price: string): { before: string; main: string; after: string } {
  const [head, ...rest] = price.split(' / ')
  const match = head.match(/^(\D*?)(\d.*)$/)
  return {
    before: match ? match[1].trim() : '',
    main: match ? match[2] : head,
    after: rest.length ? `/ ${rest.join(' / ')}` : '',
  }
}

/**
 * «Потік» packages, after the tilted three-card pricing pattern: the popular
 * package stands forward in the middle (raised, ink border, star badge), the
 * two others turn slightly towards it on wide screens. The final layout is
 * pure CSS (Stream.module.css, `.tiers`), so it is the same without JS; the
 * spring rise as the cards enter is the only motion, and it is skipped under
 * reduced motion.
 */
export function PotikPricing({
  packs,
  bookHref,
  popularLabel,
  chooseLabel,
}: {
  packs: PotikPack[]
  bookHref: string
  popularLabel: string
  chooseLabel: string
}) {
  const still = useStill()
  const three = packs.length === 3

  return (
    <div className={`${s.tiers} ${three ? s.tiersThree : ''}`}>
      {packs.map((pack, i) => {
        const price = pack.price ? splitPrice(pack.price) : null
        const side = three ? (i === 0 ? 'left' : i === 2 ? 'right' : 'middle') : 'flat'
        const body = (
          <article className={`${s.tier} ${pack.featured ? s.tierPopular : ''}`}>
            {pack.featured && (
              <p className={s.tierBadge}>
                <Star aria-hidden="true" size={14} fill="currentColor" strokeWidth={0} />
                {popularLabel}
              </p>
            )}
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
                    <Check aria-hidden="true" size={16} strokeWidth={2} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}
            <hr className={s.tierRule} />
            <PackCta pack={pack.name} href={bookHref} className={pack.featured ? s.btn : s.btnLine}>
              {chooseLabel}
            </PackCta>
          </article>
        )
        return (
          <div key={pack.name} className={s.tierSlot} data-pack={pack.name} data-side={side} data-popular={pack.featured ? '' : undefined}>
            {still ? (
              body
            ) : (
              <m.div
                initial={{ y: 50 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ type: 'spring', stiffness: 100, damping: 30, delay: 0.15 + i * 0.08 }}
                style={{ height: '100%' }}
              >
                {body}
              </m.div>
            )}
          </div>
        )
      })}
    </div>
  )
}
