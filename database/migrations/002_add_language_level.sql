ALTER TABLE public.study_items
ADD COLUMN language_level VARCHAR(2);

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_language_level_check
CHECK (
    language_level IS NULL
    OR language_level IN ('DF', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')
);

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_language_level_deck_only
CHECK (
    type = 'deck'
    OR language_level IS NULL
);

UPDATE public.study_items
SET language_level = 'DF'
WHERE type = 'deck'
  AND language_level IS NULL;