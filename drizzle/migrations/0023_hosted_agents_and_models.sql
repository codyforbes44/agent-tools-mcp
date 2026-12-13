ALTER TABLE public.agents ADD COLUMN kind text NOT NULL DEFAULT 'client' CHECK (kind IN ('client','hosted'));
ALTER TABLE public.agents ADD COLUMN model_provider text CHECK (model_provider IN ('deepseek','xai','gemini'));
ALTER TABLE public.agents ADD COLUMN model_id text CHECK (model_id IS NULL OR char_length(model_id) BETWEEN 1 AND 100);
ALTER TABLE public.agents ADD COLUMN model_secret_id uuid REFERENCES public.secrets(id) ON DELETE SET NULL;