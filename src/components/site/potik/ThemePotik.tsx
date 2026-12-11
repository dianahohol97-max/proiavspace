import type { SiteContent } from '@/lib/site/content'
import { BASE_URL } from '@/lib/seo/site'
import { ImageStreamHero, type StreamImage } from '@/components/ui/image-stream-hero'
import type { LeadFormLabels } from '../LeadForm'
import type { BookingNav, LangSwitch, PortfolioItem, SiteLabels } from '../SiteRenderer'
import { MotionRoot, Reveal } from '../motion/lazy'
import { Picture } from '../motion/Picture'
import { ContactLinks, FilterBar, GiftsBlock, TermsBlock } from '../card/blocks'
import { buildCard, mergeSkin, ratioOf } from '../card/data'
import { CardLeadForm, CardNav } from '../card/islands'
import chrome from '../card/Chrome.module.css'
import { PackCta } from '../tysha/PackCta'
import { STREAM_FONT_URL } from './fonts'
import s from './Stream.module.css'

/** The lightest source of a frame: the smallest `srcSet` candidate, else the preview. */
function lightSrc(p: PortfolioItem): string | null {
  const first = p.srcSet?.split(',')[0]?.trim().split(/\s+/)[0]
  return first || p.previewUrl
}

/**
 * «Потік» — the work comes first. On the first screen the photographer's own
 * frames ride out of the vanishing point along two mirrored rails (the image
 * stream hero, src/components/ui/image-stream-hero.tsx), the name above, the
 * booking below. The rest is the same quiet system: Inter in medium weight
 * with tight tracking, a warm off-white, hairlines and soft 12 px corners, so
 * the photographs stay the only colour on the page.
 *
 * Effects: the corridor itself (pure CSS keyframes, paused under reduced
 * motion); a slow lift of frames on hover; packages fade up as they scroll in.
 */
export function ThemePotik({
  content,
  displayName,
  logoUrl,
  portfolio,
  labels,
  langSwitch,
  leadForm,
  bookingNav,
  platformCredit = false,
}: {
  content: SiteContent
  displayName: string | null
  logoUrl: string | null
  portfolio: PortfolioItem[]
  labels: SiteLabels
  langSwitch?: LangSwitch
  leadForm?: { handle: string | null; labels: LeadFormLabels }
  bookingNav?: BookingNav
  platformCredit?: boolean
}) {
  const card = buildCard({ content, displayName, portfolio, labels, leadForm: !!leadForm, bookingNav, gridMax: 12 })
  const { brand, title, portrait, bookHref, reviews, packs, L } = card
  const skin = mergeSkin(chrome, s)
  const book = L.bookDate

  // The corridor runs on the photographer's own frames (decorative: the
  // portfolio below carries the alt texts).
  const stream: StreamImage[] = card.photos
    .map((p) => lightSrc(p))
    .filter((src): src is string => !!src)
    .slice(0, 12)
    .map((src) => ({ src }))

  const head = (label: string, heading: string) => (
    <div className={s.sectionHead}>
      {label !== heading && <span className={s.label}>{label}</span>}
      <h2 className={s.sectionTitle}>{heading}</h2>
    </div>
  )

  const heroCopy = (
    <div className={s.heroInner}>
      <div className={s.heroTop}>
        <p className={s.heroRole} data-card="role">
          {card.role}
          {card.city && (
            <span className={s.heroCity} data-card="city">
              {card.city}
            </span>
          )}
        </p>
        <h1 className={s.heroTitle} data-card="name">
          {title}
        </h1>
      </div>
      <div className={s.heroBottom}>
        {card.subtitle && <p className={s.heroLead}>{card.subtitle}</p>}
        {card.directions.length > 0 && (
          <ul className={s.directions} data-card="directions">
            {card.directions.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
        <a href={bookHref} className={s.btn} data-card="book">
          {book}
        </a>
      </div>
    </div>
  )

  return (
    <MotionRoot>
      <link rel="preload" href={STREAM_FONT_URL} as="font" type="font/woff2" crossOrigin="anonymous" />
      <div className={s.root}>
        <CardNav
          skin={skin}
          brand={brand}
          logoUrl={logoUrl}
          links={card.navLinks}
          cta={{ href: bookHref, label: book }}
          langSwitch={langSwitch}
          overHero={false}
          menuLabel={L.menu}
          closeLabel={labels.close}
          footLinks={card.contactLinks}
        />

        {/* ---- 1. first screen: the image stream ---- */}
        <header id="top" className={s.heroFrame}>
          {stream.length >= 3 ? (
            <ImageStreamHero images={stream} className={s.hero} axis={52}>
              {heroCopy}
            </ImageStreamHero>
          ) : (
            <div className={`${s.hero} ${s.heroPlain}`}>{heroCopy}</div>
          )}
        </header>

        {/* ---- 2. portfolio ---- */}
        {card.grid.length > 0 && (
          <section id="portfolio" className={`${s.section} ${s.wrap}`}>
            {head(labels.portfolio, labels.selectedWork ?? labels.portfolio)}
            <FilterBar card={card} gridId="stream-grid" s={s} />
            <div id="stream-grid" className={s.grid}>
              {card.grid.map((p) => (
                <figure key={p.id} className={s.shot} data-cat={p.category ?? ''}>
                  <div className={s.shotImg} style={{ '--r': ratioOf(p) } as React.CSSProperties}>
                    <Picture
                      src={p.previewUrl}
                      srcSet={p.srcSet}
                      avifSrcSet={p.avifSrcSet}
                      alt={p.caption || p.category || title}
                      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw"
                    />
                  </div>
                  {(p.caption || p.category) && (
                    <figcaption className={s.caption}>
                      <span>{p.caption || p.category}</span>
                      {p.caption && p.category && <span className={s.captionCat}>{p.category}</span>}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* ---- 3. packages + terms ---- */}
        {packs.length > 0 && (
          <section id="pricing" className={`${s.section} ${s.wrap}`}>
            {head(labels.pricing, labels.pricing)}
            <div className={s.packs}>
              {packs.map((pack, i) => (
                <Reveal key={pack.name} delay={i * 0.06} y={14} pack={pack.name}>
                  <article className={`${s.pack} ${pack.featured ? s.packFeatured : ''}`}>
                    {pack.featured && <p className={s.packBadge}>{L.popular}</p>}
                    <h3 className={s.packName}>{pack.name}</h3>
                    {pack.price && <p className={s.packPrice}>{pack.price}</p>}
                    {pack.includes.length > 0 && (
                      <ul className={s.packList}>
                        {pack.includes.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    )}
                    <PackCta pack={pack.name} href={bookHref} className={pack.featured ? s.btnInverse : s.btnLine}>
                      {L.choosePack}
                    </PackCta>
                  </article>
                </Reveal>
              ))}
            </div>
            <TermsBlock card={card} s={s} />
          </section>
        )}

        {/* ---- gifts & prints (optional) ---- */}
        <GiftsBlock card={card} s={{ ...s, gifts: `${s.section} ${s.wrap}` }} heading={head(L.giftsTitle, L.giftsTitle)} />

        {/* ---- 4. about ---- */}
        {content.about.text && (
          <section id="about" className={`${s.section} ${s.wrap}`}>
            <div className={`${s.about} ${portrait ? '' : s.aboutSolo}`}>
              {portrait && (
                <div className={s.aboutImg} style={{ '--r': ratioOf(portrait, '4 / 5') } as React.CSSProperties}>
                  <Picture src={portrait.previewUrl} srcSet={portrait.srcSet} alt={brand} sizes="(max-width: 760px) 60vw, 30vw" />
                </div>
              )}
              <div className={s.aboutBody}>
                <span className={s.label}>{labels.about}</span>
                <p className={s.aboutText}>{content.about.text}</p>
              </div>
            </div>
          </section>
        )}

        {/* ---- 5. reviews (optional) ---- */}
        {reviews.length > 0 && (
          <section id="reviews" className={`${s.section} ${s.wrap}`}>
            {head(L.testimonials, L.testimonials)}
            <div className={s.reviews}>
              {reviews.map((r, i) => (
                <figure key={i} className={s.review}>
                  <blockquote className={s.reviewText}>{r.text}</blockquote>
                  <figcaption className={s.reviewWho}>{r.names}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* ---- 6. booking & contacts ---- */}
        <section id="contact" className={`${s.section} ${s.wrap}`}>
          <div className={s.contact}>
            <div>
              <span className={s.label}>{labels.contacts}</span>
              <h2 className={s.sectionTitle}>{leadForm ? leadForm.labels.title : labels.contacts}</h2>
              <ContactLinks card={card} s={s} />
              {content.contact.bookingUrl && (
                <a href={content.contact.bookingUrl} className={s.btnLine}>
                  {labels.book}
                </a>
              )}
            </div>
            {leadForm && (
              <div className={s.formCard}>
                <CardLeadForm
                  skin={skin}
                  handle={leadForm.handle}
                  labels={leadForm.labels}
                  shootTypes={card.topics}
                  certificateTopic={card.certificateTopic}
                />
              </div>
            )}
          </div>
        </section>

        <footer className={`${s.footer} ${s.wrap}`}>
          <a href="#top" className={s.footName}>
            {brand}
          </a>
          <div className={s.footLinks}>
            {card.contactLinks.map((link) => (
              <a key={link.href} href={link.href} {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                {link.label}
              </a>
            ))}
            {platformCredit && (
              <a href={BASE_URL} target="_blank" rel="noopener">
                {L.madeOn}
              </a>
            )}
          </div>
        </footer>
      </div>
    </MotionRoot>
  )
}
