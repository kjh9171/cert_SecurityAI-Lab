-- Create checklist_categories table
CREATE TABLE IF NOT EXISTS checklist_categories (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  weight NUMERIC(5,2) NOT NULL,
  order_index INTEGER
);
