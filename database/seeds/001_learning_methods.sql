INSERT INTO public.learning_methods
    (slug, nome, description, icon, is_active)
VALUES
    ('flashcards', 'Flash Cards', 'Memorização por repetição', 'cards', true),
    ('words_game', 'Jogo de Palavras', 'Forme palavras a partir de letras', 'letters', true)
ON CONFLICT (slug) DO NOTHING;