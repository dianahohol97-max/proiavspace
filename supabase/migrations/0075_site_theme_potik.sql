-- 0075 — site theme «Потік» (image-stream hero). Widens sites.theme CHECK
-- from 0064 with 'potik'. Safe for the code on production (it never writes
-- the new id); without it, saving «Потік» in the editor fails on the CHECK,
-- the rest works. Apply after 0064.
alter table public.sites drop constraint if exists sites_theme_check;

alter table public.sites
  add constraint sites_theme_check check (theme in (
    -- original (old themes stay valid for existing sites)
    'tysha', 'povitria', 'plivka', 'zhurnal', 'galereia', 'arkhiv', 'prodakshn',
    -- v2 (0064)
    'start', 'nizhnist', 'kontent', 'lyst', 'portret', 'sviato', 'rozvorot',
    'indeks', 'paspartu', 'kontakt', 'temna', 'vydoshukach', 'marshrut',
    -- 0075
    'potik'
  ));
