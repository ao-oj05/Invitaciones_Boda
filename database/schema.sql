CREATE TABLE IF NOT EXISTS wedding_config (
  id integer PRIMARY KEY CHECK (id = 1),
  config jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  guest_name text NOT NULL,
  assigned_passes integer NOT NULL CHECK (assigned_passes BETWEEN 1 AND 20),
  rsvp_status text NOT NULL DEFAULT 'pending' CHECK (rsvp_status IN ('pending', 'attending', 'declined')),
  confirmed_passes integer NOT NULL DEFAULT 0 CHECK (confirmed_passes >= 0),
  guest_message text NOT NULL DEFAULT '',
  guest_names text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (confirmed_passes <= assigned_passes)
);

CREATE INDEX IF NOT EXISTS guests_status_idx ON guests (rsvp_status);
CREATE INDEX IF NOT EXISTS guests_name_idx ON guests (guest_name);

INSERT INTO wedding_config (id, config) VALUES (
  1,
  '{
    "couple_names": "Laura & Mateo",
    "wedding_date": "2027-06-19T16:00:00-06:00",
    "ceremony_name": "Ceremonia",
    "ceremony_address": "Hacienda Los Olivos, Valle de Bravo",
    "ceremony_map_url": "https://maps.google.com/?q=Valle+de+Bravo",
    "reception_name": "Recepción",
    "reception_address": "Jardín Las Nubes, Valle de Bravo",
    "reception_map_url": "https://maps.google.com/?q=Valle+de+Bravo",
    "music_url": "",
    "welcome_text": "Con mucha ilusión queremos compartir contigo el comienzo de nuestra historia juntos.",
    "dress_code": "Formal · jardín",
    "registry_url": "",
    "lodging_url": "",
    "gallery_urls": []
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO guests (slug, guest_name, assigned_passes)
VALUES ('familia-garcia', 'Familia García', 3)
ON CONFLICT (slug) DO NOTHING;
