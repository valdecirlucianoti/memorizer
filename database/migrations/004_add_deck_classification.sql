BEGIN;

ALTER TABLE public.study_items
ADD COLUMN deck_origin VARCHAR(20);

ALTER TABLE public.study_items
ADD COLUMN access_tier VARCHAR(10);

UPDATE public.study_items
SET
    deck_origin = 'community',
    access_tier = 'free'
WHERE type = 'deck';

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_deck_origin_check
CHECK (
    deck_origin IS NULL
    OR deck_origin IN ('community', 'system')
);

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_access_tier_check
CHECK (
    access_tier IS NULL
    OR access_tier IN ('free', 'vip1', 'vip2')
);

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_deck_classification_check
CHECK (
    (
        type = 'deck'
        AND deck_origin IS NOT NULL
        AND access_tier IS NOT NULL
    )
    OR
    (
        type <> 'deck'
        AND deck_origin IS NULL
        AND access_tier IS NULL
    )
);

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_community_free_check
CHECK (
    deck_origin IS DISTINCT FROM 'community'
    OR access_tier = 'free'
);

COMMIT;