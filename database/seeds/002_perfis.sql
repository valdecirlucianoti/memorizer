
INSERT INTO public.perfis
    (slug, nome, ativo, ver_todos_decks, acesso_telas_extras)
VALUES
    ('free', 'Gratuito', true, false, false),
    ('vip1', 'VIP 1', true, false, true),
    ('vip2', 'VIP 2', true, false, true),
    ('admin', 'Administrador', true, true, true)
ON CONFLICT (slug) DO NOTHING;
