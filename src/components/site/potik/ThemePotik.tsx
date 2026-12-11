import type { SiteContent } from '@/lib/site/content'
import { BASE_URL } from '@/lib/seo/site'
import { ArrowUpRight, Backpack, Camera, Clock, Instagram, Mail, MapPin, Phone, Quote, Send, Wallet } from 'lucide-react'
import { formatMessage, intlLocale } from '@/lib/i18n/format'
import { ImageStreamHero, type StreamImage } from '@/components/ui/image-stream-hero'
import type { LeadFormLabels } from '../LeadForm'
import type { BookingNav, LangSwitch, PortfolioItem, SiteBooking, SiteLabels } from '../SiteRenderer'
import { BookingWidget } from '@/components/BookingWidget'
import { FreeCalendar } from '../sviato/Calendar'
import { MotionRoot } from '../motion/lazy'
import { Picture } from '../motion/Picture'
import { BEST_ON_PAGE, buildCard, mergeSkin, ratioOf, type CardContactLink } from '../card/data'
import { CardLeadForm, CardNav } from '../card/islands'
import chrome from '../card/Chrome.module.css'
import { STREAM_FONT_URLS } from './fonts'
import { PotikPortfolio } from './PotikPortfolio'
import { PotikGifts } from './PotikGifts'
import { PotikPricing } from './PotikPricing'
import { PotikStickyBook } from './PotikStickyBook'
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
  const locale = labels.locale ?? 'uk'

  // «Пакети від …»: the lowest per-session price (hourly ones are not a whole shoot).
  const start = packs
    .filter((p) => p.unit !== 'hour')
    .map((p) => ({ p, n: Number(p.price.replace(/\D/g, '')) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => a.n - b.n)[0]
  const fromNote = start && labels.fromPrice ? formatMessage(labels.fromPrice, { price: start.p.price.replace(/^[^\d]*/, '') }, locale) : ''
  // «Червень: 3 вільні дати» — the nearest month that still has open dates.
  const firstMonth = [...freeDates].sort()[0]?.slice(0, 7)
  const monthCount = firstMonth ? freeDates.filter((d) => d.startsWith(firstMonth)).length : 0
  const monthName = firstMonth
    ? new Intl.DateTimeFormat(intlLocale(locale), { month: 'long', timeZone: 'UTC' }).format(new Date(`${firstMonth}-01T12:00:00Z`))
    : ''
  const datesNote =
    monthCount > 0 && labels.datesLeft
      ? formatMessage(labels.datesLeft, { month: monthName.charAt(0).toUpperCase() + monthName.slice(1), n: monthCount }, locale)
      : ''
  const replyNote = content.contact.replyTime && labels.replyIn ? formatMessage(labels.replyIn, { time: content.contact.replyTime }, locale) : ''
  const steps = content.process.steps
  const faq = content.faq?.items ?? []
  const telegram = card.contactLinks.find((l) => l.kind === 'telegram')
  // How the client would like an answer: only the ways the photographer has.
  const replyVia = leadForm
    ? [
        card.contactLinks.some((l) => l.kind === 'telegram') ? 'Telegram' : '',
        leadForm.labels.phone && content.contact.phone ? leadForm.labels.phone : '',
        leadForm.labels.email ?? '',
      ].filter(Boolean)
    : []
  // «Telegram · @name» → kind + value; phone and email get the form's words.
  const contactParts = (link: CardContactLink): [string, string] => {
    const [a, b] = link.label.split(' · ')
    if (b) return [a, b]
    if (link.kind === 'phone') return [leadForm?.labels.phone ?? '', link.label]
    if (link.kind === 'email') return [leadForm?.labels.email ?? '', link.label]
    return ['', link.label]
  }
  const privacyHref = leadForm?.handle ? `/${locale}/s/${leadForm.handle}/legal/privacy` : undefined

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
        {(fromNote || datesNote) && (
          <p className={s.heroNote}>
            {[fromNote, datesNote].filter(Boolean).join(' · ')}
          </p>
        )}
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
        <PotikGifts card={card} heading={head(L.giftsTitle, L.giftsTitle)} />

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
                {content.about.videoUrl && (
                  <video
                    className={s.aboutVideo}
                    src={content.about.videoUrl}
                    poster={portrait?.previewUrl}
                    controls
                    playsInline
                    preload="none"
                  />
                )}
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
                      <dd>{content.hero.areas || content.terms.travel || card.city}</dd>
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
                    <figcaption className={s.reviewWho}>
                      {r.names}
                      {(r.place || r.date) && <span className={s.reviewMeta}>{[r.place, r.date].filter(Boolean).join(' · ')}</span>}
                      {r.albumId && card.sections.some((x) => x.albums.some((a) => a.id === r.albumId)) && (
                        <a href={`#album-${r.albumId}`} className={s.reviewAlbum}>
                          {labels.openAlbum ?? labels.viewSeries}
                        </a>
                      )}
                    </figcaption>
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
              {(steps.length > 0 || replyNote) && (
                <div className={s.next}>
                  <h3 className={s.nextTitle}>{labels.nextTitle ?? labels.process}</h3>
                  {replyNote && (
                    <p className={s.nextReply}>
                      <Clock aria-hidden="true" size={16} strokeWidth={1.5} />
                      {replyNote}
                    </p>
                  )}
                  {steps.length > 0 && (
                    <ol className={s.nextSteps}>
                      {steps.map((st, i) => (
                        <li key={i}>
                          <span className={s.nextNum}>{i + 1}</span>
                          <span>
                            {st.title && <strong className={s.nextStepTitle}>{st.title}</strong>}
                            {st.text && <span className={s.nextStepText}>{st.text}</span>}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
              {fromNote && <p className={s.contactFrom}>{fromNote}</p>}
              {card.contactLinks.length > 0 && (
                <ul className={s.contactList}>
                  {card.contactLinks.map((link) => {
                    const Icon = CONTACT_ICON[link.kind]
                    const [kind, value] = contactParts(link)
                    return (
                      <li key={link.href} className={s.contactItem} data-kind={link.kind}>
                        <a href={link.href} {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                          <span className={s.contactIcon}>
                            <Icon aria-hidden="true" size={18} strokeWidth={1.5} />
                          </span>
                          <span className={s.contactText}>
                            {kind && <span className={s.contactKind}>{kind}</span>}
                            <span className={s.contactValue}>{value}</span>
                          </span>
                          <ArrowUpRight aria-hidden="true" size={18} strokeWidth={1.5} className={s.contactGo} />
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
                  extras={{
                    place: true,
                    flexible: true,
                    replyVia,
                    consent: true,
                    privacyHref,
                    privacyLabel: labels.privacyLink,
                    sentNote: replyNote,
                  }}
                />
                {telegram && labels.orTelegram && (
                  <div className={s.formAlt}>
                    {labels.orWord && <span className={s.formOr}>{labels.orWord}</span>}
                    <a href={telegram.href} className={s.btnTelegram} target="_blank" rel="noopener noreferrer">
                      <Send aria-hidden="true" size={18} strokeWidth={1.5} />
                      <span>{labels.orTelegram}</span>
                      <span className={s.btnTelegramHandle}>{telegram.label.split(' · ')[1]}</span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ---- questions and answers (optional) ---- */}
        {faq.length > 0 && (
          <section id="faq" className={`${s.section} ${s.wrap}`}>
            {head(labels.faqTitle ?? 'FAQ', labels.faqTitle ?? 'FAQ')}
            <div className={s.faq}>
              {faq.map((f) => (
                <details key={f.q} className={s.faqItem}>
                  <summary className={s.faqQ}>{f.q}</summary>
                  <p className={s.faqA}>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <PotikStickyBook
          href={showDates ? `#${datesId}` : bookHref}
          label={book}
          note={fromNote}
          className={s.sticky}
          noteClassName={s.stickyNote}
          btnClassName={s.btn}
        />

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
