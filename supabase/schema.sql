-- WhatsApp English Simulator — Supabase schema
-- Rode no Supabase SQL Editor. Script idempotente (pode rodar mais de uma vez).

-- ─────────────────────────────────────────────────────────────
-- sessions: histórico de conversas + avaliação
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  scenario_code TEXT NOT NULL,
  transcript JSONB NOT NULL DEFAULT '[]',
  evaluation JSONB,                -- pode ser NULL se a avaliação falhar
  engagement_log JSONB DEFAULT '[]',
  help_count INTEGER DEFAULT 0,
  duration_seconds INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_created_at_idx
  ON sessions (user_id, created_at DESC);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own sessions" ON sessions;
CREATE POLICY "Users read own sessions"
  ON sessions FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own sessions" ON sessions;
CREATE POLICY "Users insert own sessions"
  ON sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- invites: links de convite gerados por admins
-- Acessada apenas pelo servidor (service role). RLS ligado e SEM
-- policies => nenhum acesso via anon/authenticated key.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS invites (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  label TEXT,
  created_by UUID REFERENCES auth.users,
  used_by UUID REFERENCES auth.users,
  used_at TIMESTAMPTZ,
  revoked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- Tornar um usuário admin (vê a aba Admin em /profile):
--
-- UPDATE auth.users
--   SET raw_app_meta_data = raw_app_meta_data || '{"is_admin": true}'
--   WHERE email = 'voce@exemplo.com';
--
-- Faça logout/login para a sessão no browser refletir is_admin (aba Admin).
-- ─────────────────────────────────────────────────────────────
