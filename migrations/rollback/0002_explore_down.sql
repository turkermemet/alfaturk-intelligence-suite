DROP TABLE IF EXISTS xp_misses; DROP TABLE IF EXISTS xp_tasks; DROP TABLE IF EXISTS xp_revisions; DROP TABLE IF EXISTS xp_links; DROP TABLE IF EXISTS xp_assets;
DROP TABLE IF EXISTS xp_group_sources; DROP TABLE IF EXISTS xp_sources; DROP TABLE IF EXISTS xp_translations; DROP TABLE IF EXISTS xp_groups;
DELETE FROM d1_migrations WHERE name = '0002_explore.sql';
