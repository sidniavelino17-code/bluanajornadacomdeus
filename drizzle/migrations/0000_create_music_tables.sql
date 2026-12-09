CREATE TABLE public.songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  artist text NOT NULL DEFAULT '',
  audio_path text,
  backing_path text,
  lyrics text NOT NULL DEFAULT '',
  meetings text[] NOT NULL DEFAULT '{}',
  category text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX songs_user_id_idx ON public.songs (user_id, title);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.songs TO authenticated;
GRANT ALL ON public.songs TO service_role;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners select songs" ON public.songs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners insert songs" ON public.songs FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update songs" ON public.songs FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete songs" ON public.songs FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.slot_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  meeting_id text NOT NULL,
  category_id text NOT NULL,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX slot_items_user_idx ON public.slot_items (user_id, meeting_id, category_id, position);
CREATE INDEX slot_items_song_idx ON public.slot_items (song_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.slot_items TO authenticated;
GRANT ALL ON public.slot_items TO service_role;
ALTER TABLE public.slot_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners select slot_items" ON public.slot_items FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners insert slot_items" ON public.slot_items FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update slot_items" ON public.slot_items FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete slot_items" ON public.slot_items FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.setlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  meeting_id text NOT NULL,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX setlist_items_user_idx ON public.setlist_items (user_id, meeting_id, position);
CREATE INDEX setlist_items_song_idx ON public.setlist_items (song_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.setlist_items TO authenticated;
GRANT ALL ON public.setlist_items TO service_role;
ALTER TABLE public.setlist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners select setlist_items" ON public.setlist_items FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners insert setlist_items" ON public.setlist_items FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update setlist_items" ON public.setlist_items FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete setlist_items" ON public.setlist_items FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.play_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  meeting_id text,
  song_id uuid REFERENCES public.songs(id) ON DELETE SET NULL,
  song_title text NOT NULL,
  artist text NOT NULL DEFAULT '',
  variant text NOT NULL DEFAULT 'voz',
  played_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX play_history_user_idx ON public.play_history (user_id, played_at DESC);
CREATE INDEX play_history_song_idx ON public.play_history (song_id);
GRANT SELECT, INSERT, DELETE ON public.play_history TO authenticated;
GRANT ALL ON public.play_history TO service_role;
ALTER TABLE public.play_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners select play_history" ON public.play_history FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners insert play_history" ON public.play_history FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete play_history" ON public.play_history FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE POLICY "Owners read audio files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'audio' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners upload audio files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'audio' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners update audio files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'audio' AND (storage.foldername(name))[1] = (select auth.uid())::text) WITH CHECK (bucket_id = 'audio' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners delete audio files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'audio' AND (storage.foldername(name))[1] = (select auth.uid())::text);