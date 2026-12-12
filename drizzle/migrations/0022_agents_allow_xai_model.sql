ALTER TABLE public.agents ADD COLUMN allow_xai_model boolean NOT NULL DEFAULT false;
UPDATE public.agents SET allow_xai_model = true WHERE id = '5779c16b-8383-4d11-8b50-f8a485c9d580';