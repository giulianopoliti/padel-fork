-- Complete the existing category catalog in FV or Elite.
-- Data operation only: no schema changes, player updates or ranking resets.
-- Safe to repeat: existing categories are preserved.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

insert into public.categories (name, level, initial_score)
values
  ('9na', 9, 0),
  ('8va', 8, 0),
  ('7ma', 7, 0),
  ('6ta', 6, 0),
  ('5ta', 5, 0),
  ('4ta', 4, 0),
  ('3ra', 3, 0),
  ('2da', 2, 0),
  ('1ra', 1, 0)
on conflict (name) do nothing
returning name, level, initial_score;

do $validation$
begin
  if exists (
    select 1
    from (values
      ('9na', 9), ('8va', 8), ('7ma', 7), ('6ta', 6), ('5ta', 5),
      ('4ta', 4), ('3ra', 3), ('2da', 2), ('1ra', 1)
    ) as expected(name, level)
    left join public.categories c on c.name = expected.name
    where c.name is null or c.level is distinct from expected.level
      or c.initial_score is distinct from 0
  ) then
    raise exception 'Incomplete or inconsistent category catalog';
  end if;
end
$validation$;

commit;
