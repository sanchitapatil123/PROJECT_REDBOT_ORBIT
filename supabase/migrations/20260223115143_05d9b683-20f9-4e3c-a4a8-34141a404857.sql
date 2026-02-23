
-- Create media table for Movements gallery
CREATE TABLE public.media (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'General',
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  file_url TEXT NOT NULL,
  file_name TEXT,
  uploaded_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;

-- Everyone can view media
CREATE POLICY "Anyone can view media" ON public.media FOR SELECT USING (true);

-- Only authenticated users can insert media
CREATE POLICY "Authenticated users can upload media" ON public.media FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Only the uploader can delete
CREATE POLICY "Uploaders can delete media" ON public.media FOR DELETE USING (uploaded_by = auth.uid()::text);

-- Create storage bucket for media
INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true);

-- Storage policies
CREATE POLICY "Public media read" ON storage.objects FOR SELECT USING (bucket_id = 'media');
CREATE POLICY "Authenticated media upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'media' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated media delete" ON storage.objects FOR DELETE USING (bucket_id = 'media' AND auth.uid() IS NOT NULL);
