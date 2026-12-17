-- 001_init.sql: Initial schema for products and versioned optimization runs

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  asin CHAR(10) NOT NULL,
  marketplace VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_asin_marketplace (asin, marketplace)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS optimization_runs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL,
  fetch_source VARCHAR(20) NOT NULL,
  original_title TEXT NOT NULL,
  original_bullets JSON NOT NULL,
  original_description TEXT NULL,
  optimized_title VARCHAR(255) NOT NULL,
  item_highlights VARCHAR(255) NOT NULL,
  optimized_bullets JSON NOT NULL,
  optimized_description TEXT NOT NULL,
  keywords JSON NOT NULL,
  warnings JSON NOT NULL,
  model_name VARCHAR(60) NOT NULL,
  prompt_version VARCHAR(10) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_runs_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE,
  UNIQUE KEY uq_runs_product_version (product_id, version),
  INDEX idx_runs_product_created (product_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
