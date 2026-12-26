-- سجل التقييمات الإيجابية والسلبية لكل طالب
alter table public.students add column evals jsonb not null default '[]'::jsonb
  check (jsonb_typeof(evals) = 'array' and pg_column_size(evals) < 60000);
