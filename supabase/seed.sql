-- ============================================================================
-- SAVER – Construction Surplus Marketplace
-- Seed Data for Categories (Safe to run after 001_initial_schema.sql)
-- ============================================================================

insert into public.categories (name, slug, description, icon, sort_order)
values
  ('Carpentry', 'carpentry', 'Wood, plywood sheets, timber doors, frames, and joinery surplus.', 'Hammer', 1),
  ('Painting', 'painting', 'Interior & exterior paints, primers, rollers, brushes, and coatings.', 'Paintbrush', 2),
  ('Plumbing', 'plumbing', 'PVC & CPVC pipes, taps, valves, elbows, and bathroom fittings.', 'Wrench', 3),
  ('Electrical', 'electrical', 'Wires, modular switches, sockets, MCBs, conduits, and LED fixtures.', 'Zap', 4),
  ('Masonry', 'masonry', 'Bricks, cement bags, AAC blocks, sand, mortar, and aggregates.', 'Blocks', 5),
  ('Flooring', 'flooring', 'Ceramic & vitrified tiles, granite slabs, marble, and adhesives.', 'Grid3x3', 6),
  ('Other Materials', 'other-materials', 'Hardware, fasteners, roofing sheets, glass, and miscellaneous supplies.', 'Package', 7)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order;
