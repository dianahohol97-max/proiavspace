import type { CardData } from '../card/data'
import { Picture } from '../motion/Picture'
import { PackCta } from '../tysha/PackCta'
import s from './Stream.module.css'

/**
 * «Подарунки та друк» in «Потік»: each product shown as the thing itself on a
 * quiet table — the photo book as a hardcover with its page block, a print in
 * a white mat, the certificate as a card with the photographer's name. The
 * photographs stay the only colour; «Замовити» picks the topic in the form.
 */
export function PotikGifts({ card, heading }: { card: CardData; heading: React.ReactNode }) {
  if (card.gifts.length === 0) return null
  return (
    <section id="gifts" className={`${s.section} ${s.wrap}`}>
      {heading}
      <div className={s.gifts} data-count={card.gifts.length} role="region" aria-label={card.L.giftsTitle} tabIndex={0}>
        {card.gifts.map((g) => (
          <article key={g.kind} className={s.gift} data-gift={g.kind}>
            <div className={s.giftStage} aria-hidden="true">
              {g.kind === 'book' ? (
                <div className={s.book}>
                  <div className={s.bookPages} />
                  <div className={s.bookCover}>
                    {g.photo && <Picture src={g.photo.previewUrl} srcSet={g.photo.srcSet} alt="" sizes="(max-width: 760px) 60vw, 22vw" />}
                    <span className={s.bookSpine} />
                  </div>
                </div>
              ) : g.kind === 'prints' ? (
                <div className={s.print}>
                  <div className={s.printImg}>
                    {g.photo && <Picture src={g.photo.previewUrl} srcSet={g.photo.srcSet} alt="" sizes="(max-width: 760px) 50vw, 18vw" />}
                  </div>
                </div>
              ) : (
                <div className={s.cert}>
                  <div className={s.certImg}>
                    {g.photo && <Picture src={g.photo.previewUrl} srcSet={g.photo.srcSet} alt="" sizes="(max-width: 760px) 50vw, 18vw" />}
                  </div>
                  <span className={s.certName}>{card.brand}</span>
                  <span className={s.certWord}>{g.title}</span>
                </div>
              )}
            </div>
            <div className={s.giftBody}>
              <h3 className={s.giftTitle}>{g.title}</h3>
              {g.text && <p className={s.giftText}>{g.text}</p>}
              <div className={s.giftFoot}>
                {g.price && <span className={s.giftPrice}>{g.price}</span>}
                <PackCta pack={g.title} href={card.bookHref} className={s.giftCta}>
                  {card.L.order} <span aria-hidden="true">→</span>
                </PackCta>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
