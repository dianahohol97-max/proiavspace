import { notFound } from 'next/navigation'

/**
 * Any address inside a language that no route matches (/en/tsiny, an old
 * blog link…) → the localized 404 (../not-found.tsx) inside the language
 * layout. Without this, Next drew its default 404 page — a second <html>
 * inside ours — which broke on the client and was always in English.
 */
export default function UnknownPage() {
  notFound()
}
