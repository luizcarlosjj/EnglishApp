import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/supabase/server'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 })

  const { token, email: rawEmail, password } = body as { token?: unknown; email?: unknown; password?: unknown }
  if (typeof token !== 'string' || typeof rawEmail !== 'string' || typeof password !== 'string' || !token || !rawEmail || !password) {
    return NextResponse.json({ error: 'Preencha todos os campos.' }, { status: 400 })
  }
  const email = rawEmail.trim().toLowerCase()
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })
  if (password.length < 8) return NextResponse.json({ error: 'Senha precisa ter pelo menos 8 caracteres.' }, { status: 400 })

  const supabase = getAdminClient()

  // Claim the invite atomically — only one concurrent request can win
  const { data: claimed, error: claimErr } = await supabase
    .from('invites')
    .update({ used_at: new Date().toISOString() })
    .eq('token', token)
    .eq('revoked', false)
    .is('used_by', null)
    .is('used_at', null)
    .select('id')
    .maybeSingle()

  if (claimErr || !claimed) {
    const { data: invite } = await supabase
      .from('invites')
      .select('revoked, used_by, used_at')
      .eq('token', token)
      .maybeSingle()
    if (!invite) return NextResponse.json({ error: 'Link inválido.' }, { status: 400 })
    if (invite.revoked) return NextResponse.json({ error: 'Este link foi revogado.' }, { status: 400 })
    if (invite.used_by || invite.used_at) return NextResponse.json({ error: 'Este link já foi utilizado.' }, { status: 400 })
    return NextResponse.json({ error: 'Link inválido.' }, { status: 400 })
  }

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (createErr) {
    // Release the claim so the invite can be reused
    await supabase.from('invites').update({ used_at: null }).eq('id', claimed.id).is('used_by', null)
    const msg = createErr.message.includes('already') ? 'Este email já está cadastrado.' : createErr.message
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  await supabase.from('invites').update({ used_by: created.user.id }).eq('id', claimed.id)

  return NextResponse.json({ ok: true })
}
