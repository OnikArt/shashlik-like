-- Additive only. Originals in app_media and historical orders are preserved.
CREATE TABLE IF NOT EXISTS app_media_variants (
  media_id text NOT NULL REFERENCES app_media(id) ON DELETE CASCADE,
  width integer NOT NULL CHECK (width IN (320,480,960,1440)),
  format text NOT NULL CHECK (format IN ('webp','avif','jpeg')),
  bytes bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (media_id,width,format)
);
