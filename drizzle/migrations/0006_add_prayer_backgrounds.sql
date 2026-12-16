CREATE TABLE public.prayer_backgrounds (
 user_id uuid NOT NULL DEFAULT auth.uid(),
 kind text NOT NULL CHECK (kind IN ('forte','clamor','buscar')),
 audio_path text NOT NULL CHECK (audio_path LIKE user_id::text || '/%'),
 filename text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, kind)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prayer_backgrounds TO authenticated;
GRANT ALL ON public.prayer_backgrounds TO service_role;
ALTER TABLE public.prayer_backgrounds ENABLE ROW LEVEL SECURITY;
CREATE POLICY prayer_backgrounds_select ON public.prayer_backgrounds FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY prayer_backgrounds_insert ON public.prayer_backgrounds FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY prayer_backgrounds_update ON public.prayer_backgrounds FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY prayer_backgrounds_delete ON public.prayer_backgrounds FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);