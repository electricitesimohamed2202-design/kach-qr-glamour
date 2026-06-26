-- 2026-06-27: add comprehensive theme_data JSONB column to clients for per-client theme customization

-- Add theme_data JSONB column to store customizable theme properties
-- Schema: { primary, secondary, background, text, buttonStyle, font }
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS theme_data JSONB NOT NULL DEFAULT '{
    "primary": "#D4AF37",
    "secondary": "#161616",
    "background": "#0A0A0A",
    "text": "#FFFFFF",
    "buttonStyle": "gold",
    "font": "sans"
  }'::jsonb;

-- Create a migration helper function to ensure theme_data always has required keys
CREATE OR REPLACE FUNCTION public.ensure_theme_data_defaults()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.theme_data IS NULL OR NEW.theme_data = '{}'::jsonb THEN
    NEW.theme_data := jsonb_build_object(
      'primary', '#D4AF37',
      'secondary', '#161616',
      'background', '#0A0A0A',
      'text', '#FFFFFF',
      'buttonStyle', 'gold',
      'font', 'sans'
    );
  END IF;
  RETURN NEW;
END $$;

-- Apply the trigger before insert or update
DROP TRIGGER IF EXISTS clients_theme_data_defaults ON public.clients;
CREATE TRIGGER clients_theme_data_defaults
  BEFORE INSERT OR UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_theme_data_defaults();

-- Optional: backfill existing rows with safe defaults (only if theme_data is empty)
UPDATE public.clients
SET theme_data = jsonb_build_object(
  'primary', '#D4AF37',
  'secondary', '#161616',
  'background', '#0A0A0A',
  'text', '#FFFFFF',
  'buttonStyle', 'gold',
  'font', 'sans'
)
WHERE theme_data = '{}'::jsonb OR theme_data IS NULL;
