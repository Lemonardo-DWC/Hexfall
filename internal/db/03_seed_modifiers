-- Hexfall: the three daily modifiers from the proposal.
-- Safe to run more than once.

-- AI-assisted

INSERT INTO modifiers (key, params) VALUES
  ('double_pacifist',   '{"bonus_multiplier": 2}'),
  ('heavy_retaliation', '{"hit_threshold": 0.30, "damage_multiplier": 1.5}'),
  ('splash_attack',     '{"radius": 1}')
ON CONFLICT (key) DO NOTHING;
