import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';

const { Pool } = pg;
const COOKIE_NAME = 'nexus_session';

function getPool() {
  if (!process.env.DATABASE_URL) {
    const error = new Error('DATABASE_URL is not configured.');
    error.status = 503;
    throw error;
  }
  if (!globalThis.nexusPool) {
    const connectionUrl = new URL(process.env.DATABASE_URL);
    const isLocal = ['localhost', '127.0.0.1', '::1'].includes(connectionUrl.hostname);
    connectionUrl.searchParams.set('sslmode', isLocal ? 'disable' : 'verify-full');
    globalThis.nexusPool = new Pool({
      connectionString: connectionUrl.toString(),
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
    });
  }
  return globalThis.nexusPool;
}

function send(res, status, data) {
  res.status(status).setHeader('Content-Type', 'application/json');
  return res.end(JSON.stringify(data));
}

function readBody(req) {
  if (Buffer.isBuffer(req.body)) req.body = req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return req.body;
  if (!req.body || typeof req.body !== 'string') return {};
  try {
    return JSON.parse(req.body);
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.status = 400;
    throw error;
  }
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${token}; HttpOnly; Path=/; Max-Age=604800; SameSite=Lax${secure}`);
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secure}`);
}

function createToken(user) {
  ensureJwtSecret();
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function ensureJwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
    const error = new Error('JWT_SECRET must be configured with at least 24 characters.');
    error.status = 503;
    throw error;
  }
}

async function userFromRequest(req) {
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((part) => {
    const index = part.indexOf('=');
    return [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  }));
  if (!cookies[COOKIE_NAME]) return null;
  try {
    const payload = jwt.verify(cookies[COOKIE_NAME], process.env.JWT_SECRET);
    const { rows } = await getPool().query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [payload.sub],
    );
    return rows[0] || null;
  } catch (error) {
    if (error.status) throw error;
    return null;
  }
}

async function requireUser(req) {
  const user = await userFromRequest(req);
  if (!user) {
    const error = new Error('Please sign in to continue.');
    error.status = 401;
    throw error;
  }
  return user;
}

async function requireAdmin(req) {
  const user = await requireUser(req);
  if (user.role !== 'admin') {
    const error = new Error('Administrator access is required.');
    error.status = 403;
    throw error;
  }
  return user;
}

function validString(value, maxLength = 500) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

function validUuid(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function validateProduct(body) {
  const categories = ['Gaming', 'Ultrabook', 'Workstation', 'Student'];
  const price = Number(body.price);
  const stock = Number(body.stock);
  if (!validString(body.name, 160) || !validString(body.brand, 80)
      || !categories.includes(body.category) || !Number.isFinite(price) || price < 0 || price > 99999999.99
      || !Number.isInteger(stock) || stock < 0 || stock > 2147483647 || !validString(body.description, 4000)) {
    const error = new Error('Provide a name, brand, valid category, non-negative price and stock, and description.');
    error.status = 400;
    throw error;
  }
  return {
    name: body.name.trim(),
    brand: body.brand.trim(),
    category: body.category,
    price,
    stock,
    description: body.description.trim(),
    specs: body.specs && typeof body.specs === 'object' && !Array.isArray(body.specs) ? body.specs : {},
    image_url: typeof body.image_url === 'string' ? body.image_url.trim() : '',
    model_url: typeof body.model_url === 'string' && body.model_url.trim() ? body.model_url.trim() : null,
  };
}

async function authRoutes(req, res, segments) {
  const method = req.method;
  const route = segments[1];
  if (route === 'register' && method === 'POST') {
    const body = readBody(req);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!validString(body.name, 100) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) {
      return send(res, 400, { error: 'Enter your name, a valid email, and a password of at least 8 characters.' });
    }
    ensureJwtSecret();
    const pool = getPool();
    const hash = await bcrypt.hash(body.password, 12);
    try {
      const { rows } = await pool.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role',
        [body.name.trim(), email, hash],
      );
      setSessionCookie(res, createToken(rows[0]));
      return send(res, 201, { user: rows[0] });
    } catch (error) {
      if (error.code === '23505') return send(res, 409, { error: 'An account with this email already exists.' });
      throw error;
    }
  }
  if (route === 'login' && method === 'POST') {
    ensureJwtSecret();
    const body = readBody(req);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
      [email],
    );
    if (!rows[0] || typeof body.password !== 'string' || !(await bcrypt.compare(body.password, rows[0].password_hash))) {
      return send(res, 401, { error: 'Email or password is incorrect.' });
    }
    const { password_hash, ...user } = rows[0];
    setSessionCookie(res, createToken(user));
    return send(res, 200, { user });
  }
  if (route === 'logout' && method === 'POST') {
    clearSessionCookie(res);
    return send(res, 200, { success: true });
  }
  if (route === 'me' && method === 'GET') {
    return send(res, 200, { user: await userFromRequest(req) });
  }
  return send(res, 405, { error: 'Method not allowed.' });
}

async function productRoutes(req, res, segments) {
  const pool = getPool();
  const id = segments[1];
  if (id && !validUuid(id)) return send(res, 400, { error: 'Product ID must be a valid UUID.' });
  if (!id && req.method === 'GET') {
    const query = req.query || {};
    const values = [];
    const sortOptions = {
      newest: 'created_at DESC',
      price_asc: 'price ASC',
      price_desc: 'price DESC',
      name: 'name ASC',
    };
    let sql = 'SELECT * FROM products';
    const clauses = [];
    for (const [key, raw] of Object.entries(query)) {
      if (key === 'brand' || key === 'category' || key === 'ram') {
        values.push(String(raw));
        clauses.push(key === 'ram' ? `specs->>'RAM' = $${values.length}` : `${key} = $${values.length}`);
      } else if (key === 'search' && String(raw).trim()) {
        values.push(`%${String(raw).slice(0, 100)}%`);
        clauses.push(`(name ILIKE $${values.length} OR brand ILIKE $${values.length} OR description ILIKE $${values.length})`);
      } else if ((key === 'minPrice' || key === 'maxPrice') && Number.isFinite(Number(raw))) {
        values.push(Number(raw));
        clauses.push(`price ${key === 'minPrice' ? '>=' : '<='} $${values.length}`);
      }
    }
    if (clauses.length) sql += ` WHERE ${clauses.join(' AND ')}`;
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, Number.parseInt(query.limit, 10) || 24));
    values.push(limit, (page - 1) * limit);
    sql += ` ORDER BY ${sortOptions[query.sort] || sortOptions.newest} LIMIT $${values.length - 1} OFFSET $${values.length}`;
    const { rows } = await pool.query(sql, values);
    return send(res, 200, { products: rows });
  }
  if (id && req.method === 'GET') {
    const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    return rows[0] ? send(res, 200, { product: rows[0] }) : send(res, 404, { error: 'Product not found.' });
  }
  if (!id && req.method === 'POST') {
    await requireAdmin(req);
    const product = validateProduct(readBody(req));
    const { rows } = await pool.query(
      `INSERT INTO products (name, brand, category, price, stock, description, specs, image_url, model_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [product.name, product.brand, product.category, product.price, product.stock, product.description, JSON.stringify(product.specs), product.image_url, product.model_url],
    );
    return send(res, 201, { product: rows[0] });
  }
  if (id && req.method === 'PUT') {
    await requireAdmin(req);
    const product = validateProduct(readBody(req));
    const { rows } = await pool.query(
      `UPDATE products SET name=$1, brand=$2, category=$3, price=$4, stock=$5, description=$6,
       specs=$7, image_url=$8, model_url=$9 WHERE id=$10 RETURNING *`,
      [product.name, product.brand, product.category, product.price, product.stock, product.description, JSON.stringify(product.specs), product.image_url, product.model_url, id],
    );
    return rows[0] ? send(res, 200, { product: rows[0] }) : send(res, 404, { error: 'Product not found.' });
  }
  if (id && req.method === 'DELETE') {
    await requireAdmin(req);
    const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [id]);
    return rowCount ? send(res, 200, { success: true }) : send(res, 404, { error: 'Product not found.' });
  }
  return send(res, 405, { error: 'Method not allowed.' });
}

async function cartRoutes(req, res, user) {
  const pool = getPool();
  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `SELECT c.id, c.product_id, c.quantity, p.name, p.brand, p.price, p.stock, p.image_url, p.category
       FROM cart_items c JOIN products p ON p.id = c.product_id WHERE c.user_id = $1 ORDER BY p.name`,
      [user.id],
    );
    return send(res, 200, { items: rows });
  }
  const body = readBody(req);
  const itemId = body.itemId || (req.query && req.query.itemId);
  const productId = body.productId;
  if (req.method === 'POST') {
    const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
    if (!validUuid(productId) || !Number.isInteger(quantity) || quantity < 1) return send(res, 400, { error: 'A valid product and quantity are required.' });
    const product = await pool.query('SELECT id, stock FROM products WHERE id = $1', [productId]);
    if (!product.rows[0]) return send(res, 404, { error: 'Product not found.' });
    if (quantity > product.rows[0].stock) return send(res, 409, { error: 'Requested quantity exceeds available stock.' });
    const { rows } = await pool.query(
      `INSERT INTO cart_items AS current_cart (user_id, product_id, quantity) VALUES ($1,$2,$3)
       ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = current_cart.quantity + EXCLUDED.quantity
       WHERE current_cart.quantity + EXCLUDED.quantity <= $4
       RETURNING *`,
      [user.id, productId, quantity, product.rows[0].stock],
    );
    if (!rows[0]) return send(res, 409, { error: 'Requested quantity exceeds available stock.' });
    return send(res, 200, { item: rows[0] });
  }
  if (req.method === 'PUT') {
    const quantity = Number(body.quantity);
    if (!validUuid(itemId) || !Number.isInteger(quantity) || quantity < 1) return send(res, 400, { error: 'A valid item and quantity are required.' });
    const { rows } = await pool.query(
      `UPDATE cart_items c SET quantity=$1 FROM products p
       WHERE c.product_id=p.id AND c.id=$2 AND c.user_id=$3 AND p.stock >= $1 RETURNING c.*`,
      [quantity, itemId, user.id],
    );
    if (rows[0]) return send(res, 200, { item: rows[0] });
    const found = await pool.query('SELECT id FROM cart_items WHERE id=$1 AND user_id=$2', [itemId, user.id]);
    return send(res, found.rowCount ? 409 : 404, { error: found.rowCount ? 'Requested quantity exceeds available stock.' : 'Cart item not found.' });
  }
  if (req.method === 'DELETE') {
    const id = itemId || body.id;
    if (!validUuid(id)) return send(res, 400, { error: 'A valid cart item ID is required.' });
    const { rowCount } = await pool.query('DELETE FROM cart_items WHERE id=$1 AND user_id=$2', [id, user.id]);
    return rowCount ? send(res, 200, { success: true }) : send(res, 404, { error: 'Cart item not found.' });
  }
  return send(res, 405, { error: 'Method not allowed.' });
}

async function orderRoutes(req, res, user) {
  const pool = getPool();
  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `SELECT o.*, COALESCE(json_agg(json_build_object(
        'id', oi.id, 'product_id', oi.product_id, 'name', p.name, 'quantity', oi.quantity,
        'price_at_purchase', oi.price_at_purchase, 'image_url', p.image_url
      )) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id
       LEFT JOIN products p ON p.id=oi.product_id WHERE o.user_id=$1
       GROUP BY o.id ORDER BY o.created_at DESC`,
      [user.id],
    );
    return send(res, 200, { orders: rows });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  const body = readBody(req);
  if (!validString(body.shipping_name, 160) || !validString(body.shipping_address, 1000)
      || !validString(body.phone, 40)) {
    return send(res, 400, { error: 'Name, shipping address, and phone are required.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: cart } = await client.query(
      `SELECT c.product_id, c.quantity, p.name, p.price, p.stock
       FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.user_id=$1
       FOR UPDATE OF c, p`,
      [user.id],
    );
    if (!cart.length) {
      await client.query('ROLLBACK');
      return send(res, 400, { error: 'Your cart is empty.' });
    }
    const unavailable = cart.find((item) => item.quantity > item.stock);
    if (unavailable) {
      await client.query('ROLLBACK');
      return send(res, 409, { error: `${unavailable.name} no longer has enough stock.` });
    }
    const total = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    if (!Number.isFinite(total) || total > 99999999.99) {
      await client.query('ROLLBACK');
      return send(res, 400, { error: 'Order total exceeds the supported checkout limit.' });
    }
    const { rows: orders } = await client.query(
      `INSERT INTO orders (user_id,total,shipping_name,shipping_address,phone)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [user.id, total.toFixed(2), body.shipping_name.trim(), body.shipping_address.trim(), body.phone.trim()],
    );
    const order = orders[0];
    for (const item of cart) {
      await client.query(
        'INSERT INTO order_items (order_id,product_id,quantity,price_at_purchase) VALUES ($1,$2,$3,$4)',
        [order.id, item.product_id, item.quantity, item.price],
      );
      const update = await client.query(
        'UPDATE products SET stock=stock-$1 WHERE id=$2 AND stock >= $1',
        [item.quantity, item.product_id],
      );
      if (!update.rowCount) throw Object.assign(new Error(`${item.name} stock changed during checkout.`), { status: 409 });
    }
    await client.query('DELETE FROM cart_items WHERE user_id=$1', [user.id]);
    await client.query('COMMIT');
    return send(res, 201, { order });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.status === 409) return send(res, 409, { error: error.message });
    throw error;
  } finally {
    client.release();
  }
}

async function adminOrderRoutes(req, res) {
  await requireAdmin(req);
  const pool = getPool();
  const id = req.query && req.query.id;
  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `SELECT o.*, u.email, COALESCE(json_agg(json_build_object(
        'name',p.name,'quantity',oi.quantity,'price_at_purchase',oi.price_at_purchase
      )) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o JOIN users u ON u.id=o.user_id LEFT JOIN order_items oi ON oi.order_id=o.id
       LEFT JOIN products p ON p.id=oi.product_id GROUP BY o.id,u.email ORDER BY o.created_at DESC`,
    );
    return send(res, 200, { orders: rows });
  }
  if (req.method === 'PUT') {
    const body = readBody(req);
    const idToUpdate = id || body.id;
    const statuses = ['processing', 'shipped', 'delivered', 'cancelled'];
    if (!validUuid(idToUpdate) || !statuses.includes(body.status)) return send(res, 400, { error: 'A valid order ID and status are required.' });
    const { rows } = await pool.query('UPDATE orders SET status=$1 WHERE id=$2 RETURNING *', [body.status, idToUpdate]);
    return rows[0] ? send(res, 200, { order: rows[0] }) : send(res, 404, { error: 'Order not found.' });
  }
  return send(res, 405, { error: 'Method not allowed.' });
}

export default async function handler(req, res) {
  try {
    const routedPath = req.query && req.query.__api_path;
    const requestUrl = typeof routedPath === 'string' ? `/api/${routedPath}` : req.url;
    const pathname = new URL(requestUrl, 'http://localhost').pathname;
    const segments = pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if (segments[0] !== 'api') return send(res, 404, { error: 'Not found.' });
    if (segments[1] === 'health' && req.method === 'GET') {
      await getPool().query('SELECT 1');
      return send(res, 200, { status: 'ok', database: 'connected' });
    }
    if (segments[1] === 'auth') return await authRoutes(req, res, segments.slice(1));
    if (segments[1] === 'products') return await productRoutes(req, res, segments.slice(1));
    if (segments[1] === 'cart') return await cartRoutes(req, res, await requireUser(req));
    if (segments[1] === 'orders') return await orderRoutes(req, res, await requireUser(req));
    if (segments[1] === 'admin' && segments[2] === 'orders') return await adminOrderRoutes(req, res);
    return send(res, 404, { error: 'API route not found.' });
  } catch (error) {
    const databaseStatuses = { '22P02': 400, '23503': 409, '23514': 400 };
    const status = Number.isInteger(error.status) ? error.status : databaseStatuses[error.code] || 500;
    if (status >= 500) console.error('NEXUS API error:', error);
    let message = error.message;
    if (status >= 500 && status !== 503) {
      message = process.env.NODE_ENV === 'production'
        ? 'The server could not complete your request.'
        : error.message;
    } else if (status === 400 && error.code) {
      message = 'The request contains invalid data.';
    } else if (status === 409 && error.code) {
      message = 'This item cannot be changed because it is in use.';
    }
    return send(res, status, { error: message });
  }
}
