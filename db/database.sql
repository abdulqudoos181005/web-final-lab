CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Gaming', 'Ultrabook', 'Workstation', 'Student')),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  description TEXT NOT NULL DEFAULT '',
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_url TEXT NOT NULL DEFAULT '',
  model_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (brand, name)
);

CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'shipped', 'delivered', 'cancelled')),
  shipping_name TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price_at_purchase NUMERIC(10, 2) NOT NULL CHECK (price_at_purchase >= 0)
);

CREATE INDEX IF NOT EXISTS products_category_idx ON products(category);
CREATE INDEX IF NOT EXISTS orders_user_created_idx ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS cart_items_user_idx ON cart_items(user_id);

INSERT INTO users (name, email, password_hash, role) VALUES
  ('NEXUS Administrator', 'admin@nexus.example', crypt('NexusAdmin#2026', gen_salt('bf', 12)), 'admin'),
  ('Alex Morgan', 'alex@example.com', crypt('NexusCustomer#2026', gen_salt('bf', 12)), 'customer')
ON CONFLICT (email) DO NOTHING;

INSERT INTO products (name, brand, category, price, stock, description, specs, image_url, model_url) VALUES
  ('ROG Zephyrus G16', 'ASUS', 'Gaming', 2499, 8, 'A thin, quiet powerhouse with an OLED display and next-generation graphics. Built to make demanding games and creative work feel effortless.', '{"Processor":"Intel Core Ultra 9 185H","GPU":"NVIDIA GeForce RTX 4070","RAM":"32GB","Storage":"1TB SSD","Display":"16-inch 2.5K OLED 240Hz"}', 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=1200&q=85', NULL),
  ('Legion Pro 7i', 'Lenovo', 'Gaming', 2799, 6, 'Desktop-class gaming performance in a beautifully engineered chassis, with a bright 16-inch display and advanced cooling.', '{"Processor":"Intel Core i9-14900HX","GPU":"NVIDIA GeForce RTX 4080","RAM":"32GB","Storage":"1TB SSD","Display":"16-inch WQXGA 240Hz"}', 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=1200&q=85', NULL),
  ('Stealth 16 AI Studio', 'MSI', 'Gaming', 2199, 5, 'A refined creator and gaming companion with ray-tracing graphics, a color-rich OLED panel, and a travel-friendly build.', '{"Processor":"Intel Core Ultra 9 185H","GPU":"NVIDIA GeForce RTX 4070","RAM":"32GB","Storage":"1TB SSD","Display":"16-inch QHD+ OLED 240Hz"}', 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1200&q=85', NULL),
  ('MacBook Air 15', 'Apple', 'Ultrabook', 1499, 12, 'Remarkably light with room to spread out. The silent, all-day design makes a brilliant everyday partner for work and study.', '{"Processor":"Apple M3 8-core","GPU":"10-core integrated","RAM":"16GB","Storage":"512GB SSD","Display":"15.3-inch Liquid Retina"}', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=85', NULL),
  ('XPS 14', 'Dell', 'Ultrabook', 1899, 7, 'A precision-built laptop with an immersive OLED display and serious performance in a compact, considered form.', '{"Processor":"Intel Core Ultra 7 155H","GPU":"NVIDIA GeForce RTX 4050","RAM":"32GB","Storage":"1TB SSD","Display":"14.5-inch 3.2K OLED"}', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=85', NULL),
  ('Spectre x360 14', 'HP', 'Ultrabook', 1599, 9, 'A flexible OLED touchscreen, thoughtful details, and all-day battery life make this 2-in-1 ready for your changing plans.', '{"Processor":"Intel Core Ultra 7 155H","GPU":"Intel Arc integrated","RAM":"16GB","Storage":"1TB SSD","Display":"14-inch 2.8K OLED Touch"}', 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1200&q=85', NULL),
  ('ThinkPad P1 Gen 7', 'Lenovo', 'Workstation', 3299, 4, 'ISV-certified performance, workstation graphics, and the legendary ThinkPad keyboard for serious work wherever it happens.', '{"Processor":"Intel Core Ultra 9 185H","GPU":"NVIDIA RTX 3000 Ada","RAM":"64GB","Storage":"2TB SSD","Display":"16-inch 4K OLED"}', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=85', NULL),
  ('Precision 5690', 'Dell', 'Workstation', 3599, 3, 'A mobile workstation for demanding CAD, visual effects, and data workflows, with pro-grade graphics and a stunning display.', '{"Processor":"Intel Core Ultra 9 185H","GPU":"NVIDIA RTX 3500 Ada","RAM":"64GB","Storage":"2TB SSD","Display":"16-inch UHD+ OLED"}', 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=1200&q=85', NULL),
  ('MacBook Pro 16', 'Apple', 'Workstation', 3499, 5, 'A powerhouse for professional creative work, combining exceptional sustained performance with a Liquid Retina XDR display.', '{"Processor":"Apple M3 Pro 12-core","GPU":"18-core integrated","RAM":"36GB","Storage":"1TB SSD","Display":"16.2-inch Liquid Retina XDR"}', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=85', NULL),
  ('IdeaPad Slim 5', 'Lenovo', 'Student', 749, 15, 'An easy-to-carry everyday laptop with a vivid display, dependable performance, and enough battery to stay in the flow.', '{"Processor":"AMD Ryzen 7 8845HS","GPU":"Radeon 780M integrated","RAM":"16GB","Storage":"512GB SSD","Display":"14-inch WUXGA OLED"}', 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=1200&q=85', NULL),
  ('Inspiron 14 Plus', 'Dell', 'Student', 899, 11, 'A versatile study companion with a sharp 2.5K screen, modern connectivity, and a comfortable keyboard for long sessions.', '{"Processor":"Intel Core Ultra 7 155H","GPU":"Intel Arc integrated","RAM":"16GB","Storage":"1TB SSD","Display":"14-inch 2.5K IPS"}', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=85', NULL),
  ('Pavilion Plus 14', 'HP', 'Student', 699, 14, 'A smart first laptop for classes and side projects, with a crisp OLED display and reliable performance in a compact design.', '{"Processor":"AMD Ryzen 5 8645HS","GPU":"Radeon 760M integrated","RAM":"16GB","Storage":"512GB SSD","Display":"14-inch 2.8K OLED"}', 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1200&q=85', NULL)
ON CONFLICT (brand, name) DO UPDATE SET
  category = EXCLUDED.category,
  price = EXCLUDED.price,
  stock = EXCLUDED.stock,
  description = EXCLUDED.description,
  specs = EXCLUDED.specs,
  image_url = EXCLUDED.image_url,
  model_url = EXCLUDED.model_url;
