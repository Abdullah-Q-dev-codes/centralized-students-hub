-- Add new mark categories to the enum
ALTER TYPE mark_category ADD VALUE IF NOT EXISTS 'task1';
ALTER TYPE mark_category ADD VALUE IF NOT EXISTS 'task2';
ALTER TYPE mark_category ADD VALUE IF NOT EXISTS 'test1';
ALTER TYPE mark_category ADD VALUE IF NOT EXISTS 'test2';