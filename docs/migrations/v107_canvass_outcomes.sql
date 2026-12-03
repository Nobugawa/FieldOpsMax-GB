-- Not applied. Run this before multi-select visit outcomes can be stored.
-- canvass_visits.outcome stays the primary outcome. outcomes holds every chip.
-- Allowed values match the existing outcome check. The app uses
-- spoke_gatekeeper and spoke_decision_maker (not spoke_to_*).

alter table public.canvass_visits
  add column if not exists outcomes text[] not null default '{}';

alter table public.canvass_visits
  drop constraint if exists canvass_visits_outcomes_check;

alter table public.canvass_visits
  add constraint canvass_visits_outcomes_check
  check (
    outcomes <@ array[
      'closed',
      'no_one_available',
      'left_materials',
      'spoke_gatekeeper',
      'spoke_decision_maker',
      'intel_only',
      'interested',
      'callback_requested',
      'not_interested',
      'already_has_vendor',
      'do_not_contact',
      'skipped'
    ]::text[]
  );

update public.canvass_visits
set outcomes = array[outcome]
where outcomes = '{}'
  and outcome is not null;
