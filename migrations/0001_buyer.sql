CREATE TABLE payers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  inn TEXT NOT NULL,
  kpp TEXT NOT NULL,
  address TEXT NOT NULL,
  email TEXT NOT NULL,
  is_fictional INTEGER NOT NULL CHECK (is_fictional IN (0, 1)),
  note TEXT NOT NULL
) STRICT;

CREATE TABLE orders (
  number TEXT PRIMARY KEY,
  payer_id INTEGER NOT NULL REFERENCES payers(id),
  currency TEXT NOT NULL CHECK (currency = 'RUB')
) STRICT;

CREATE TABLE order_items (
  order_number TEXT NOT NULL REFERENCES orders(number),
  id INTEGER NOT NULL CHECK (id > 0),
  client_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  supplier_name TEXT,
  supplier_sku TEXT,
  unit_price_kopecks INTEGER CHECK (unit_price_kopecks >= 0),
  shipping_eta TEXT,
  PRIMARY KEY (order_number, id),
  CHECK (
    (supplier_name IS NULL AND supplier_sku IS NULL AND unit_price_kopecks IS NULL AND shipping_eta IS NULL)
    OR (supplier_name IS NOT NULL AND supplier_sku IS NOT NULL AND unit_price_kopecks IS NOT NULL)
  )
) STRICT;

CREATE TABLE invoices (
  number TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE REFERENCES orders(number),
  filename TEXT NOT NULL,
  is_training INTEGER NOT NULL CHECK (is_training IN (0, 1)),
  note TEXT NOT NULL,
  payment_status TEXT NOT NULL CHECK (payment_status IN ('unpaid', 'paid'))
) STRICT;
