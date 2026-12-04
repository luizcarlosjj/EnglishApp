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
-- usage_daily: contador diário por usuário (limite de requisições
-- de IA e minutos de voz). Só o servidor acessa (service role).
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usage_daily (
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  day DATE NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  voice_seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

ALTER TABLE usage_daily ENABLE ROW LEVEL SECURITY;

-- Incrementa e devolve o total do dia (horário de Brasília) numa única operação
CREATE OR REPLACE FUNCTION increment_usage(p_user UUID, p_requests INT DEFAULT 1, p_voice_seconds INT DEFAULT 0)
RETURNS TABLE (out_requests INT, out_voice_seconds INT)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO usage_daily AS u (user_id, day, requests, voice_seconds)
  VALUES (p_user, (now() AT TIME ZONE 'America/Sao_Paulo')::date, p_requests, p_voice_seconds)
  ON CONFLICT (user_id, day) DO UPDATE
    SET requests = u.requests + EXCLUDED.requests,
        voice_seconds = u.voice_seconds + EXCLUDED.voice_seconds
  RETURNING u.requests, u.voice_seconds;
$$;

REVOKE ALL ON FUNCTION increment_usage(UUID, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION increment_usage(UUID, INT, INT) TO service_role;

-- ─────────────────────────────────────────────────────────────
-- study_context: digest do Notion (vocabulário, erros, aulas),
-- 1 linha por usuário. Escrita só pelo servidor; usuário lê a sua.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS study_context (
  user_id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  digest JSONB NOT NULL,
  hash TEXT NOT NULL,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE study_context ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own study context" ON study_context;
CREATE POLICY "Users read own study context"
  ON study_context FOR SELECT USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- Tornar um usuário admin (vê a aba Admin em /profile):
--
-- UPDATE auth.users
--   SET raw_app_meta_data = raw_app_meta_data || '{"is_admin": true}'
--   WHERE email = 'voce@exemplo.com';
--
-- Faça logout/login para a sessão no browser refletir is_admin (aba Admin).
-- ─────────────────────────────────────────────────────────────
