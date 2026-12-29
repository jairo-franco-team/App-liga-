-- FCM usa una credencial aleatoria por instalación, distinta del token Google.
-- Nunca se guarda el secreto original. El token sigue siendo un dato privado.
CREATE TABLE IF NOT EXISTS ljr_fcm_subscriptions (
  installation_key TEXT PRIMARY KEY CHECK (installation_key ~ '^[a-f0-9]{64}$'),
  token TEXT NOT NULL UNIQUE CHECK (length(token) BETWEEN 32 AND 2048),
  category TEXT NOT NULL DEFAULT 'Todas',
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
