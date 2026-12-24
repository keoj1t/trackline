CREATE TABLE IF NOT EXISTS public.sectors(search_id TEXT NOT NULL REFERENCES public.searches(id),idx INTEGER NOT NULL,user_id TEXT NOT NULL REFERENCES public.users(id),status TEXT NOT NULL,PRIMARY KEY(search_id,idx));
ALTER TABLE public.sectors ENABLE ROW LEVEL SECURITY;
