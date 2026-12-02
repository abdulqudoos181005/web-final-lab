import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import LaptopScene from '../components/LazyLaptopScene.jsx';
import { ProductGrid } from '../components/SiteChrome.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api, apiErrorMessage, money } from '../lib/api.js';

const categories = ['Gaming', 'Ultrabook', 'Workstation', 'Student'];
const commonRams = ['8GB', '16GB', '32GB', '64GB'];

function PageIntro({ eyebrow, title, copy, children }) {
  return <section className="page-intro"><div className="page-intro-glow" /><div className="page-intro-content"><p className="eyebrow"><span className="eyebrow-mark">✳</span> {eyebrow}</p><h1>{title}</h1>{copy && <p className="page-intro-copy">{copy}</p>}{children}</div></section>;
}

function ErrorNotice({ children }) {
  return children ? <div className="notice error-notice">{children}</div> : null;
}

export function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: initialCategory,
    brand: '',
    ram: '',
    minPrice: '',
    maxPrice: '',
    sort: 'newest',
  });
  const [searchInput, setSearchInput] = useState(filters.search);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const brands = ['Apple', 'ASUS', 'Dell', 'HP', 'Lenovo', 'MSI'];

  useEffect(() => {
    const timer = window.setTimeout(() => setFilters((current) => ({ ...current, search: searchInput })), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''));
    setSearchParams(query, { replace: true });
    api(`products?${query.toString()}`).then((result) => {
      if (active) setProducts(result.products);
    }).catch((reason) => {
      if (active) setError(apiErrorMessage(reason));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [filters, setSearchParams]);

  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const clear = () => {
    setFilters({ search: '', category: '', brand: '', ram: '', minPrice: '', maxPrice: '', sort: 'newest' });
    setSearchInput('');
  };
  return (
    <main>
      <PageIntro eyebrow="THE NEXUS COLLECTION" title={<>Find your next<br /><span>favorite thing.</span></>} copy="A little less scrolling. A lot more finding the right fit." />
      <section className="shop-section section-pad">
        <div className="shop-toolbar">
          <label className="search-field"><span>⌕</span><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search laptops, brands, specs..." aria-label="Search laptops" /><kbd>↵</kbd></label>
          <label className="sort-field"><span>Sort by</span><select value={filters.sort} onChange={(event) => change('sort', event.target.value)}><option value="newest">Featured</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="name">Name</option></select></label>
        </div>
        <div className="shop-layout">
          <aside className="filter-panel">
            <div className="filter-title"><h2>Filters</h2><button onClick={clear}>Clear all</button></div>
            <label className="filter-label">Category<select value={filters.category} onChange={(event) => change('category', event.target.value)}><option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
            <label className="filter-label">Brand<select value={filters.brand} onChange={(event) => change('brand', event.target.value)}><option value="">All brands</option>{brands.map((brand) => <option key={brand}>{brand}</option>)}</select></label>
            <label className="filter-label">Memory<select value={filters.ram} onChange={(event) => change('ram', event.target.value)}><option value="">Any memory</option>{commonRams.map((ram) => <option key={ram}>{ram}</option>)}</select></label>
            <div className="filter-label">Price range<div className="price-inputs"><label><span>$</span><input inputMode="numeric" type="number" min="0" placeholder="Min" value={filters.minPrice} onChange={(event) => change('minPrice', event.target.value)} /></label><i>—</i><label><span>$</span><input inputMode="numeric" type="number" min="0" placeholder="Max" value={filters.maxPrice} onChange={(event) => change('maxPrice', event.target.value)} /></label></div></div>
            <div className="filter-callout"><span>✳</span><p>Not sure where to start?</p><Link to="/#faq">We've got answers ↗</Link></div>
          </aside>
          <div className="shop-results"><div className="results-meta"><span>{loading ? 'Finding your fit…' : `${products.length} machine${products.length === 1 ? '' : 's'} to explore`}</span><span className="results-live"><i /> LIVE COLLECTION</span></div>
            <ErrorNotice>{error}</ErrorNotice>
            {loading ? <div className="loading-products"><span className="loader-dot" /> Finding your fit</div> : products.length ? <ProductGrid products={products} /> : <div className="empty-results"><span>⌕</span><h2>No matches. Yet.</h2><p>Try clearing a filter or changing your search.</p><button className="button button-outline" onClick={clear}>Clear filters</button></div>}
          </div>
        </div>
      </section>
    </main>
  );
}

export function ProductDetail() {
  const { id } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [color, setColor] = useState('#b7c5bd');
  const [adding, setAdding] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const colors = [{ name: 'Silver', value: '#b7c5bd' }, { name: 'Graphite', value: '#555b59' }, { name: 'Lunar green', value: '#9ab594' }];
  useEffect(() => {
    setProduct(null);
    setError('');
    api(`products/${encodeURIComponent(id)}`).then((result) => setProduct(result.product)).catch((reason) => setError(apiErrorMessage(reason)));
  }, [id]);

  const addToCart = async () => {
    const bounds = document.querySelector('.detail-add')?.getBoundingClientRect();
    setAdding(true);
    try {
      await add(product.id);
      if (bounds) window.dispatchEvent(new CustomEvent('nexus:fly-to-cart', { detail: { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 } }));
    } catch (reason) { setError(reason.message); }
    finally { setAdding(false); }
  };
  if (error && !product) return <main className="section-pad"><ErrorNotice>{error}</ErrorNotice><Link to="/shop" className="text-link">Back to collection ↗</Link></main>;
  if (!product) return <main className="loading-page"><span className="loader-dot" /> Loading your machine</main>;
  const specs = product.specs && typeof product.specs === 'object' ? product.specs : {};
  const specEntries = Object.entries(specs);
  return (
    <main className="product-detail-page">
      <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/shop">Collection</Link><span>/</span><b>{product.name}</b></div>
      <div className="detail-layout section-pad">
        <div className="detail-gallery">
          <div className="detail-viewer">
            <span className="viewer-label">360° INTERACTIVE VIEW</span>
            <LaptopScene className="detail-laptop-scene" color={color} modelUrl={product.model_url || ''} controls viewIndex={imageIndex} />
            <div className="viewer-hint">DRAG TO EXPLORE <span>↗</span></div>
          </div>
          <div className="gallery-thumbs">{['Overview', 'Side profile', 'Keyboard'].map((view, index) => <button key={view} className={imageIndex === index ? 'gallery-thumb active' : 'gallery-thumb'} onClick={() => setImageIndex(index)} aria-label={`Show ${view.toLowerCase()} view`}><div className={`thumb-laptop thumb-${index}`}><i /></div><span>{view}</span></button>)}</div>
        </div>
        <div className="detail-info">
          <p className="eyebrow"><span className="eyebrow-mark">✳</span> {product.brand.toUpperCase()} / {product.category.toUpperCase()}</p>
          <h1>{product.name}</h1>
          <div className="detail-price">{money(product.price)} <span>USD</span></div>
          <p className="detail-description">{product.description}</p>
          <div className="detail-stock"><i className={Number(product.stock) > 0 ? 'stock-dot' : 'stock-dot out'} />{product.stock > 0 ? `${product.stock} in stock — ready when you are` : 'Currently out of stock'}</div>
          <div className="detail-option"><div className="detail-option-label"><span>Finish</span><span>{colors.find((option) => option.value === color)?.name}</span></div><div className="color-options">{colors.map((option) => <button key={option.value} className={color === option.value ? 'color-swatch selected' : 'color-swatch'} style={{ '--swatch': option.value }} onClick={() => setColor(option.value)} aria-label={option.name} />)}</div></div>
          <motion.button className="button button-lime full-button detail-add magnetic" whileTap={{ scale: 0.98 }} onClick={addToCart} disabled={!product.stock || adding}>{adding ? 'Adding to your bag…' : product.stock ? 'Add to bag' : 'Out of stock'} <span>↗</span></motion.button>
          <div className="detail-perks"><span>✳ Secure checkout</span><span>↗ Carefully shipped</span></div>
          <div className="spec-table"><div className="spec-table-title"><h2>The essentials.</h2><span>AT A GLANCE</span></div>{specEntries.length ? specEntries.map(([key, value], index) => <motion.div className="spec-row" key={key} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.08 }}><span>{key}</span><b>{String(value)}</b></motion.div>) : <p className="muted-copy">Full specifications are being updated.</p>}</div>
        </div>
      </div>
      <section className="section-pad detail-story"><p className="eyebrow">MADE FOR MORE</p><h2>Bring your ideas<br /><span>into focus.</span></h2><p>{product.description}</p></section>
    </main>
  );
}

export function CartPage() {
  const { items, total, update, remove } = useCart();
  const [error, setError] = useState('');
  const runAction = async (action) => {
    setError('');
    try { await action(); } catch (reason) { setError(reason.message); }
  };
  return <main><PageIntro eyebrow="YOUR BAG" title={<>Good choices.<br /><span>Great things ahead.</span></>} copy="Everything you need for what's next." /><section className="section-pad cart-page-content">{error && <ErrorNotice>{error}</ErrorNotice>}{items.length ? <div className="cart-page-layout"><div className="cart-page-items">{items.map((item) => <div className="cart-page-item" key={item.id}><div className="mini-product large"><div className="mini-screen" /></div><div className="cart-page-item-main"><Link to={`/product/${item.product_id}`}><span>{item.brand}</span><h2>{item.name}</h2></Link><p>{money(item.price)} each</p><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => runAction(() => item.quantity > 1 ? update(item.id, item.quantity - 1) : remove(item.id))}>−</button><span>{item.quantity}</span><button aria-label="Increase quantity" disabled={item.quantity >= item.stock} onClick={() => runAction(() => update(item.id, item.quantity + 1))}>+</button></div></div><strong>{money(item.price * item.quantity)}</strong><button className="remove-item" onClick={() => runAction(() => remove(item.id))} aria-label={`Remove ${item.name}`}>×</button></div>)}</div><aside className="order-summary"><p className="eyebrow">ORDER SUMMARY</p><div><span>Subtotal</span><b>{money(total)}</b></div><div><span>Shipping</span><b>Calculated next</b></div><hr /><div className="summary-total"><span>Total</span><b>{money(total)}</b></div><Link className="button button-lime full-button" to="/checkout">Continue to checkout <span>↗</span></Link><Link className="text-link" to="/shop">Continue exploring</Link></aside></div> : <div className="empty-results cart-empty"><span>◌</span><h2>Your bag is taking a breather.</h2><p>Find something worth carrying.</p><Link className="button button-lime" to="/shop">Explore laptops <span>↗</span></Link></div>}</section></main>;
}

export function Checkout() {
  const { user, loading } = useAuth();
  const { items, total, refresh } = useCart();
  const navigate = useNavigate();
  const [values, setValues] = useState({ shipping_name: user?.name || '', shipping_address: '', phone: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => setValues((current) => ({ ...current, shipping_name: user?.name || current.shipping_name })), [user]);
  if (loading) return <main className="loading-page">Preparing secure checkout…</main>;
  if (!user) return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
  if (!items.length) return <main className="section-pad empty-results cart-empty"><h2>Your bag is empty.</h2><Link to="/shop" className="button button-lime">Find a laptop</Link></main>;
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { order } = await api('orders', { method: 'POST', body: values });
      await refresh();
      navigate(`/order-success/${order.id}`);
    } catch (reason) {
      setError(reason.message);
    } finally { setSubmitting(false); }
  };
  return <main><PageIntro eyebrow="ALMOST THERE" title={<>A few details.<br /><span>Then it's yours.</span></>} copy="Where should we send your next favorite thing?" /><section className="section-pad checkout-layout"><form className="checkout-form" onSubmit={submit}><ErrorNotice>{error}</ErrorNotice><h2>Shipping details</h2><label>Full name<input required maxLength="160" autoComplete="name" value={values.shipping_name} onChange={(event) => setValues({ ...values, shipping_name: event.target.value })} /></label><label>Shipping address<textarea required maxLength="1000" autoComplete="street-address" rows="3" value={values.shipping_address} onChange={(event) => setValues({ ...values, shipping_address: event.target.value })} /></label><label>Phone number<input required maxLength="40" type="tel" autoComplete="tel" value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} /></label><button className="button button-lime full-button" disabled={submitting}>{submitting ? 'Placing your order…' : 'Place order'} <span>↗</span></button><p className="checkout-legal">By placing your order, you agree to our terms of service.</p></form><aside className="order-summary checkout-summary"><p className="eyebrow">YOUR ORDER</p>{items.map((item) => <div className="checkout-line" key={item.id}><span>{item.name} <i>× {item.quantity}</i></span><b>{money(item.price * item.quantity)}</b></div>)}<hr /><div className="summary-total"><span>Total</span><b>{money(total)}</b></div><p className="checkout-legal">Secure checkout · Shipping details encrypted</p></aside></section></main>;
}

export function OrderSuccess() {
  const { id } = useParams();
  return <main className="success-page"><div className="confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ '--i': index, '--left': `${(index * 37 + 3) % 100}%` }} />)}</div><div className="success-content"><div className="success-check">✓</div><p className="eyebrow">ORDER CONFIRMED</p><h1>It's happening.<br /><span>Something great.</span></h1><p>Your order is in. We'll take it from here.</p><div className="order-id">ORDER REFERENCE <b>{id.slice(0, 8).toUpperCase()}</b></div><div className="success-actions"><Link to="/orders" className="button button-lime">Track your order <span>↗</span></Link><Link to="/shop" className="button button-outline">Keep exploring</Link></div></div></main>;
}

export function AuthPage({ mode = 'login' }) {
  const { user, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const registration = mode === 'register';
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/orders'} replace />;
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (registration) await register(values.name, values.email, values.password);
      else await login(values.email, values.password);
      navigate(location.state?.from || '/shop', { replace: true });
    } catch (reason) {
      setError(reason.message);
    } finally { setBusy(false); }
  };
  return <main className="auth-page"><div className="auth-glow" /><div className="auth-card"><Link className="brand" to="/"><span className="brand-symbol">N</span><span>NEXUS<span className="lime-text">.</span></span></Link><p className="eyebrow">{registration ? 'A GOOD PLACE TO START' : 'WELCOME BACK'}</p><h1>{registration ? <>Make room for<br /><span>what's next.</span></> : <>Good to see<br /><span>you again.</span></>}</h1><p className="auth-copy">{registration ? 'Create an account to save your favorites and keep track of every order.' : 'Sign in to pick up right where you left off.'}</p><form onSubmit={submit}><ErrorNotice>{error}</ErrorNotice>{registration && <label>Your name<input required maxLength="100" autoComplete="name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></label>}<label>Email address<input required type="email" autoComplete="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} /></label><label>Password<input required type="password" minLength="8" maxLength="128" autoComplete={registration ? 'new-password' : 'current-password'} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></label><button className="button button-lime full-button" disabled={busy}>{busy ? 'One moment…' : registration ? 'Create account' : 'Sign in'} <span>↗</span></button></form><p className="auth-switch">{registration ? 'Already have an account?' : 'New around here?'} <Link to={registration ? '/login' : '/register'}>{registration ? 'Sign in' : 'Create an account'} ↗</Link></p></div></main>;
}

export function MyOrders() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!user) return;
    api('orders').then((result) => setOrders(result.orders)).catch((reason) => setError(reason.message));
  }, [user]);
  if (!loading && !user) return <Navigate to="/login" replace state={{ from: '/orders' }} />;
  return <main><PageIntro eyebrow="YOUR JOURNEY" title={<>Every good thing,<br /><span>all in one place.</span></>} copy="Order updates, neatly gathered." /><section className="section-pad orders-section"><ErrorNotice>{error}</ErrorNotice>{orders.length ? <div className="orders-list">{orders.map((order) => <article className="order-card" key={order.id}><div className="order-card-head"><div><span>ORDER PLACED</span><b>{new Date(order.created_at).toLocaleDateString()}</b></div><div><span>ORDER TOTAL</span><b>{money(order.total)}</b></div><div><span>STATUS</span><b className={`order-status status-${order.status}`}>{order.status}</b></div><span className="order-ref">#{order.id.slice(0, 8).toUpperCase()}</span></div><div className="order-card-products">{order.items.map((item) => <div className="order-mini-item" key={item.id}><div className="mini-product"><div className="mini-screen" /></div><div><b>{item.name}</b><span>Quantity {item.quantity} · {money(item.price_at_purchase)}</span></div></div>)}</div></article>)}</div> : !error && <div className="empty-results"><h2>No orders just yet.</h2><p>The next thing you love is out there.</p><Link to="/shop" className="button button-lime">Find your machine <span>↗</span></Link></div>}</section></main>;
}

const emptyProduct = { name: '', brand: '', category: 'Ultrabook', price: '', stock: 0, description: '', processor: '', ram: '16GB', storage: '', display: '', image_url: '', model_url: '' };
function productToForm(product) {
  return {
    name: product.name, brand: product.brand, category: product.category,
    price: product.price, stock: product.stock, description: product.description,
    processor: product.specs?.Processor || '', ram: product.specs?.RAM || '16GB',
    storage: product.specs?.Storage || '', display: product.specs?.Display || '',
    image_url: product.image_url || '', model_url: product.model_url || '',
  };
}
function formToProduct(form) {
  return {
    name: form.name, brand: form.brand, category: form.category, price: Number(form.price),
    stock: Number(form.stock), description: form.description, image_url: form.image_url,
    model_url: form.model_url, specs: { Processor: form.processor, RAM: form.ram, Storage: form.storage, Display: form.display },
  };
}

export function AdminDashboard() {
  const { user, loading } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const [productResult, orderResult] = await Promise.all([api('products?limit=48'), api('admin/orders')]);
    setProducts(productResult.products);
    setOrders(orderResult.orders);
  };
  useEffect(() => { if (user?.role === 'admin') load().catch((reason) => setError(reason.message)); }, [user]);
  if (loading) return <main className="loading-page">Opening your dashboard…</main>;
  if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
  if (user.role !== 'admin') return <main className="section-pad"><ErrorNotice>Administrator access is required.</ErrorNotice><Link to="/" className="text-link">Return home ↗</Link></main>;
  const edit = (product) => { setEditing(product.id); setForm(productToForm(product)); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const reset = () => { setEditing(null); setForm(emptyProduct); };
  const save = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api(editing ? `products/${editing}` : 'products', { method: editing ? 'PUT' : 'POST', body: formToProduct(form) });
      await load();
      reset();
      setMessage(editing ? 'Product updated.' : 'Product created.');
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };
  const removeProduct = async (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return;
    setError('');
    try {
      await api(`products/${product.id}`, { method: 'DELETE' });
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setMessage('Product removed.');
    } catch (reason) { setError(reason.message); }
  };
  const changeStatus = async (order, status) => {
    setError('');
    try {
      await api(`admin/orders?id=${encodeURIComponent(order.id)}`, { method: 'PUT', body: { status } });
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item));
    } catch (reason) { setError(reason.message); }
  };
  const formFields = [
    ['name', 'Product name'], ['brand', 'Brand'], ['price', 'Price (USD)'], ['stock', 'Stock'],
    ['processor', 'Processor'], ['ram', 'RAM'], ['storage', 'Storage'], ['display', 'Display'],
    ['image_url', 'Image URL'], ['model_url', '3D model URL (.glb)'],
  ];
  return <main className="admin-page"><PageIntro eyebrow="NEXUS / ADMIN" title={<>Behind the<br /><span>good stuff.</span></>} copy="Manage the collection and keep orders moving." /><section className="section-pad admin-content"><ErrorNotice>{error}</ErrorNotice>{message && <div className="notice success-notice">{message}</div>}<div className="admin-stats"><div><span>IN THE COLLECTION</span><b>{products.length}</b></div><div><span>ORDERS TO DATE</span><b>{orders.length}</b></div><div><span>NEEDS ATTENTION</span><b>{orders.filter((order) => order.status === 'processing').length}</b></div></div><div className="admin-layout"><form className="admin-form" onSubmit={save}><div className="admin-panel-heading"><p className="eyebrow">{editing ? 'EDIT THE DETAILS' : 'ADD TO THE COLLECTION'}</p><h2>{editing ? 'Update machine.' : 'New machine.'}</h2></div><div className="admin-form-grid">{formFields.map(([key, label]) => <label key={key}>{label}<input required={['name', 'brand', 'price', 'stock', 'processor', 'ram', 'storage', 'display'].includes(key)} type={key === 'price' || key === 'stock' ? 'number' : 'text'} min={key === 'price' || key === 'stock' ? '0' : undefined} step={key === 'price' ? '0.01' : '1'} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>)}<label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label className="admin-description">Description<textarea required maxLength="4000" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label></div><div className="admin-form-actions"><button disabled={busy} className="button button-lime">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add machine'} <span>↗</span></button>{editing && <button type="button" className="button button-outline" onClick={reset}>Cancel</button>}</div></form><section className="admin-products"><div className="admin-panel-heading"><p className="eyebrow">CURRENT COLLECTION</p><h2>The lineup.</h2></div>{products.map((product) => <div className="admin-product-row" key={product.id}><div className="mini-product"><div className="mini-screen" /></div><div className="admin-product-name"><b>{product.name}</b><span>{product.brand} · {money(product.price)}</span></div><label className="admin-stock">Stock<input type="number" min="0" value={product.stock} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, stock: Number(event.target.value) } : item))} onBlur={async (event) => { try { await api(`products/${product.id}`, { method: 'PUT', body: formToProduct({ ...productToForm(product), stock: event.target.value }) }); } catch (reason) { setError(reason.message); load().catch((loadError) => setError(loadError.message)); } }} /></label><button className="admin-row-action" onClick={() => edit(product)} aria-label={`Edit ${product.name}`}>✎</button><button className="admin-row-action danger-action" onClick={() => removeProduct(product)} aria-label={`Delete ${product.name}`}>×</button></div>)}</section></div><section className="admin-orders"><div className="admin-panel-heading"><p className="eyebrow">FULFILLMENT</p><h2>Orders in motion.</h2></div>{orders.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>STATUS</th><th>UPDATE</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td>#{order.id.slice(0, 8).toUpperCase()}<small>{new Date(order.created_at).toLocaleDateString()}</small></td><td>{order.shipping_name}<small>{order.email}</small></td><td>{money(order.total)}</td><td><span className={`order-status status-${order.status}`}>{order.status}</span></td><td><select value={order.status} onChange={(event) => changeStatus(order, event.target.value)} aria-label={`Update order ${order.id} status`}>{['processing', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div> : <p className="muted-copy">Orders will appear here when someone checks out.</p>}</section></section></main>;
}

export function NotFound() {
  return <main className="not-found"><span>404 / LOST IN THE CLOUD</span><h1>Well, this is<br /><em>unexpected.</em></h1><p>The page you’re looking for has moved on to its next adventure.</p><Link className="button button-lime" to="/">Take me home <span>↗</span></Link></main>;
}
