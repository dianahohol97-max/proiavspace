'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getStorage } from '@/lib/storage'
import { isOwnBrandKey, MAX_LOGO_BYTES } from '@/lib/storage/keys'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { Locale } from '@/lib/i18n/config'

async function requireUser() {
  const supabase = createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/uk/login')
  return { supabase, user }
}

export async function updateDisplayName(locale: Locale, formData: FormData): Promise<void> {
  const { supabase, user } = await requireUser()
  const displayName = String(formData.get('display_name') ?? '').trim()
  const displayNameEn = String(formData.get('display_name_en') ?? '').trim()

  // One client-facing contact link; a bare handle/domain gets https:// so the
  // gallery button always opens something.
  let contactUrl = String(formData.get('contact_url') ?? '').trim()
  if (contactUrl && !/^(https?:|mailto:|tel:)/i.test(contactUrl)) {
    contactUrl = `https://${contactUrl.replace(/^@/, 'instagram.com/')}`
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: displayName || null,
      display_name_en: displayNameEn || null,
      contact_url: contactUrl || null,
      watermark_enabled: formData.get('watermark_enabled') === 'on',
    })
    .eq('user_id', user.id)
  if (error) throw new Error(`Failed to update profile: ${error.message}`)

  revalidatePath(`/${locale}/dashboard/settings`)
  // Land back with a confirmation flag so the form can say it saved.
  redirect(`/${locale}/dashboard/settings?saved=1`)
}

/** Called by LogoUploader after the direct PUT to R2 succeeded. */
export async function saveLogoKey(locale: Locale, key: string): Promise<void> {
  const { supabase, user } = await requireUser()

  if (!isOwnBrandKey(user.id, key)) {
    throw new Error('Logo key outside your brand prefix')
  }

  // The object must really be there and stay small: the upload URL signs the
  // size, but the stored object is what counts.
  const storage = getStorage()
  const stored = await storage.head(key)
  if (!stored) throw new Error('Logo upload not found')
  if (stored.sizeBytes > MAX_LOGO_BYTES || !stored.contentType?.startsWith('image/')) {
    await storage.delete([key])
    throw new Error('Logo file rejected')
  }

  // logo_url is written only here, with the service client (migration 0073
  // revokes it from the user's own client), so the stored value is always a
  // key that passed the checks above.
  const admin = createSupabaseAdminClient()
  if (!admin) throw new Error('Storage not configured')

  const { data: profile } = await supabase
    .from('profiles')
    .select('logo_url')
    .eq('user_id', user.id)
    .single()

  const { error } = await admin
    .from('profiles')
    .update({ logo_url: key })
    .eq('user_id', user.id)
  if (error) throw new Error(`Failed to save logo: ${error.message}`)

  // Replace, not accumulate: drop the previous logo object — but only one that
  // provably belongs to this user. Never delete a key just because a row says so.
  const previous = profile?.logo_url
  if (previous !== key && isOwnBrandKey(user.id, previous)) {
    await storage.delete([previous]).catch((cause: unknown) =>
      console.error('saveLogoKey: old logo delete failed', cause)
    )
  }

  revalidatePath(`/${locale}/dashboard/settings`)
}
