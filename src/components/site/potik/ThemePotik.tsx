import type { SiteContent } from '@/lib/site/content'
import { BASE_URL } from '@/lib/seo/site'
import { Backpack, Camera, Clock, Instagram, Mail, MapPin, Phone, Quote, Send, Wallet } from 'lucide-react'
import { ImageStreamHero, type StreamImage } from '@/components/ui/image-stream-hero'
import type { LeadFormLabels } from '../LeadForm'
import type { BookingNav, LangSwitch, PortfolioItem, SiteBooking, SiteLabels } from '../SiteRenderer'
import { BookingWidget } from '@/components/BookingWidget'
import { FreeCalendar } from '../sviato/Calendar'
import { MotionRoot } from '../motion/lazy'
import { Picture } from '../motion/Picture'
import { GiftsBlock } from '../card/blocks'
import { BEST_ON_PAGE, buildCard, mergeSkin, ratioOf, type CardContactLink } from '../card/data'
import { CardLeadForm, CardNav } from '../card/islands'
import chrome from '../card/Chrome.module.css'
import { STREAM_FONT_URLS } from './fonts'
import { PotikPortfolio } from './PotikPortfolio'
import { PotikPricing } from './PotikPricing'
import s from './Stream.module.css'

/** The lightest source of a frame: the smallest `srcSet` candidate, else the preview. */
function lightSrc(p: PortfolioItem): string | null {
  const first = p.srcSet?.split(',')[0]?.trim().split(/\s+/)[0]
  return first || p.previewUrl
}

const TERM_ICON = { prepayment: Wallet, delivery: Clock, travel: MapPin, bring: Backpack } as const
const CONTACT_ICON: Record<CardContactLink['kind'], typeof Phone> = { phone: Phone, telegram: Send, instagram: Instagram, email: Mail }
/** Corridor cards in the same soft corners as the rest of the page. */
const CORRIDOR = { cardRadius: 0.9 }

/**
 * «Потік» — the work comes first. On the first screen the photographer's best
 * frames ride out of the vanishing point along two mirrored rails (the image
 * stream hero, src/components/ui/image-stream-hero.tsx), the name above in a
 * light book serif (Spectral), the booking below. The rest is one quiet
 * system, like a printed album: Spectral for names and headings, Inter for
 * text, a warm off-white, hairlines, 10 px controls and 14 px pictures, so the
 * photographs stay the only colour on the page.
 *
 * Portfolio: «Усі» = the best frames; sections with albums (PotikPortfolio).
 * Packages: any number, per session or per hour (PotikPricing).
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
  freeDates = [],
  booking,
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
  /** yyyy-mm-dd, Kyiv time: open dates (real sites) or sample ones (demos). */
  freeDates?: string[]
  /** Booking on and open dates: the widget goes inside the dates section. */
  booking?: SiteBooking
}) {
  const card = buildCard({ content, displayName, portfolio, labels, leadForm: !!leadForm, bookingNav, gridMax: 12 })
  const { brand, title, portrait, bookHref, reviews, packs, L } = card
  const sectionNames = new Set(card.sections.map((x) => x.label))
  // Free dates: a calendar; a date leads to the booking widget when booking is
  // on, else to the form with the date filled in.
  const showDates = freeDates.length > 0 || !!booking
  const datesId = booking ? 'booking' : 'dates'
  const navLinks =
    showDates && !booking
      ? [...card.navLinks.slice(0, -1), { href: '#dates', label: L.freeDates }, card.navLinks[card.navLinks.length - 1]]
      : card.navLinks
  const skin = mergeSkin(chrome, s)
  const book = L.bookDate

  // The corridor runs on the photographer's own frames (decorative: the
  // portfolio below carries the alt texts).
  const stream: StreamImage[] = [...card.best, ...card.photos.filter((p) => !card.best.includes(p))]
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
              <li key={d}>
                {sectionNames.has(d) ? (
                  <a href="#portfolio" className={s.chip} data-portfolio-tab={d}>
                    {d}
                  </a>
                ) : (
                  <span className={s.chip}>{d}</span>
                )}
              </li>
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
      {STREAM_FONT_URLS.map((href) => (
        <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="anonymous" />
      ))}
      <div className={s.root}>
        <CardNav
          skin={skin}
          brand={brand}
          logoUrl={logoUrl}
          links={navLinks}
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
            <ImageStreamHero images={stream} className={s.hero} axis={52} path={CORRIDOR}>
              {heroCopy}
            </ImageStreamHero>
          ) : (
            <div className={`${s.hero} ${s.heroPlain}`}>{heroCopy}</div>
          )}
        </header>

        {/* ---- 2. portfolio: the best, then sections with albums ---- */}
        {card.best.length > 0 && (
          <section id="portfolio" className={`${s.section} ${s.wrap}`}>
            {head(labels.portfolio, labels.portfolio)}
            <PotikPortfolio
              best={card.best}
              onPage={BEST_ON_PAGE}
              sections={card.sections}
              fallbackAlt={title}
              labels={{
                all: L.filterAll,
                photos: labels.photos,
                locale: labels.locale,
                back: labels.backToPortfolio ?? labels.portfolio,
                openAlbum: labels.openAlbum ?? labels.viewSeries,
                more: labels.moreWork ?? labels.allPortfolio ?? labels.portfolio,
                bestTitle: labels.selectedWork ?? labels.portfolio,
                portfolio: labels.portfolio,
              }}
            />
          </section>
        )}

        {/* ---- 3. packages + terms ---- */}
        {packs.length > 0 && (
          <section id="pricing" className={`${s.section} ${s.wrap}`}>
            {head(labels.pricing, labels.pricing)}
            <PotikPricing
              regionLabel={labels.pricing}
              packs={packs}
              bookHref={bookHref}
              popularLabel={L.popular}
              chooseLabel={L.choosePack}
              perHourLabel={labels.perHour ?? '/ год'}
            />
            {card.terms.length > 0 && (
              <div className={s.terms}>
                <h3 className={s.termsTitle}>{L.termsTitle}</h3>
                <ol className={s.termsList}>
                  {card.terms.map((t, i) => {
                    const Icon = TERM_ICON[t.key]
                    return (
                      <li key={t.key} className={s.termsItem}>
                        <span className={s.termsNum}>{String(i + 1).padStart(2, '0')}</span>
                        <Icon aria-hidden="true" size={18} strokeWidth={1.5} className={s.termsIcon} />
                        <span className={s.termsLabel}>{t.label}</span>
                        <span className={s.termsText}>{t.text}</span>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </section>
        )}

        {/* ---- gifts & prints (optional) ---- */}
        <GiftsBlock card={card} s={{ ...s, gifts: `${s.section} ${s.wrap}` }} heading={head(L.giftsTitle, L.giftsTitle)} />

        {/* ---- 4. about: the photographer's own portrait ---- */}
        {content.about.text && (
          <section id="about" className={`${s.section} ${s.wrap}`}>
            <div className={`${s.about} ${portrait ? '' : s.aboutSolo}`}>
              {portrait && (
                <div className={s.aboutImg} style={{ '--r': ratioOf(portrait, '4 / 5') } as React.CSSProperties}>
                  <Picture src={portrait.previewUrl} srcSet={portrait.srcSet} alt={brand} sizes="(max-width: 760px) 92vw, 40vw" />
                </div>
              )}
              <div>
                <h2 className={s.label}>{labels.about}</h2>
                <p className={s.aboutText}>{content.about.text}</p>
                <p className={s.signature}>{brand}</p>
                <dl className={s.facts}>
                  <div>
                    <dt>
                      <Camera aria-hidden="true" size={16} strokeWidth={1.5} />
                      {card.role}
                    </dt>
                    <dd>{card.directions.join(', ')}</dd>
                  </div>
                  {card.city && (
                    <div>
                      <dt>
                        <MapPin aria-hidden="true" size={16} strokeWidth={1.5} />
                        {card.city}
                      </dt>
                      <dd>{content.terms.travel || card.city}</dd>
                    </div>
                  )}
                </dl>
                <a href={bookHref} className={s.btn}>
                  {book}
                </a>
              </div>
            </div>
          </section>
        )}

        {/* ---- 5. reviews (optional): the couple's frame, their words ---- */}
        {reviews.length > 0 && (
          <section id="reviews" className={`${s.section} ${s.wrap}`}>
            {head(L.testimonials, L.testimonials)}
            <div className={s.reviews} role="region" aria-label={L.testimonials} tabIndex={0}>
              {reviews.map((r, i) => (
                <figure key={i} className={s.review}>
                  {r.photo && (
                    <div className={s.reviewImg}>
                      <Picture src={r.photo.previewUrl} srcSet={r.photo.srcSet} alt={r.names} sizes="(max-width: 760px) 80vw, 30vw" />
                    </div>
                  )}
                  <div className={s.reviewBody}>
                    <Quote aria-hidden="true" size={24} strokeWidth={1.5} className={s.reviewMark} />
                    <blockquote className={s.reviewText}>{r.text}</blockquote>
                    <figcaption className={s.reviewWho}>{r.names}</figcaption>
                  </div>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* ---- free dates and booking ---- */}
        {showDates && (
          <section id={datesId} className={`${s.section} ${s.wrap}`}>
            <div className={s.dates}>
              <div className={s.datesSide}>
                {head(L.freeDates, booking ? booking.sectionTitle : L.freeDates)}
                {!booking && labels.datesHint && <p className={s.contactLead}>{labels.datesHint}</p>}
                {!booking && (
                  <a href={bookHref} className={s.btn}>
                    {book}
                  </a>
                )}
              </div>
              <div className={s.datesMain}>
                {freeDates.length > 0 && (
                  <FreeCalendar
                    dates={freeDates}
                    href={booking ? '#booking-widget' : bookHref}
                    locale={labels.locale}
                    title={L.freeDates}
                    freeWord={L.freeShort}
                    s={s}
                  />
                )}
                {booking && (
                  <div id="booking-widget" className={s.bookingWidget}>
                    <BookingWidget
                      handle={booking.handle}
                      locale={booking.locale}
                      slots={booking.slots}
                      methods={booking.methods}
                      labels={booking.widgetLabels}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ---- 6. booking & contacts ---- */}
        <section id="contact" className={`${s.section} ${s.wrap}`}>
          <div className={s.contact}>
            <div className={s.contactSide}>
              <span className={s.label}>{labels.contacts}</span>
              <h2 className={s.sectionTitle}>{leadForm ? leadForm.labels.title : labels.contacts}</h2>
              {labels.contactLead && <p className={s.contactLead}>{labels.contactLead}</p>}
              {card.contactLinks.length > 0 && (
                <ul className={s.contactList}>
                  {card.contactLinks.map((link) => {
                    const Icon = CONTACT_ICON[link.kind]
                    return (
                      <li key={link.href} className={s.contactItem} data-kind={link.kind}>
                        <a href={link.href} {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                          <Icon aria-hidden="true" size={18} strokeWidth={1.5} />
                          <span>{link.label}</span>
                        </a>
                      </li>
                    )
                  })}
                </ul>
              )}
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
