-- N_r: التحريري من 40، وهو مع العملي (20) يكوّن الاختبار من 60
create or replace function public.valid_grades(g jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(g) <> 'object' then false else not exists (
    select 1 from jsonb_each(g) e
    where not case
      when jsonb_typeof(e.value) <> 'number' then false
      when e.key = 'pr' or e.key ~ '^[12]_t$' then (e.value)::numeric between 0 and 20
      when e.key ~ '^[12]_[0-3]$' then (e.value)::numeric between 0 and 10
      when e.key ~ '^[12]_4$' then (e.value)::numeric between 0 and 60
      when e.key ~ '^[12]_r$' then (e.value)::numeric between 0 and 40
      when e.key ~ '^[12]_x$' then (e.value)::numeric between 0 and 5
      else false end
  ) end
$$;
