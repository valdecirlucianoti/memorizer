ALTER TABLE public.study_items
DROP CONSTRAINT study_items_parent_id_fkey;

ALTER TABLE public.study_items
ADD CONSTRAINT study_items_parent_id_fkey
FOREIGN KEY (parent_id)
REFERENCES public.study_items(id)
ON DELETE CASCADE;