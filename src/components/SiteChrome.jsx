import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { money } from '../lib/api.js';

gsap.registerPlugin(ScrollTrigger);

export function Preloader() {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      setProgress(100);
      setDone(true);
      return undefined;
    }
    let value = 0;
    const timer = window.setInterval(() => {
      value = Math.min(100, value + Math.ceil(Math.random() * 13));
      setProgress(value);
      if (value >= 100) {
        window.clearInterval(timer);
        window.setTimeout(() => setDone(true), 280);
      }
    }, 75);
    return () => window.clearInterval(timer);
  }, [reduced]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div className="preloader" initial={{ y: 0 }} exit={{ y: '-105%', transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }}>
          <motion.div className="preloader-mark" initial={{ opacity: 0, scale: 0.82 }} animate={{ opacity: 1, scale: 1 }}>
            <span className="brand-symbol">N</span>
            <span>NEXUS<span className="lime-text">.</span></span>
          </motion.div>
          <div className="preloader-count">{String(progress).padStart(3, '0')}<span>%</span></div>
          <div className="preloader-track"><motion.div animate={{ width: `${progress}%` }} /></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function MotionSetup() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return undefined;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.85 });
    const ticker = (time) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);
    const reveal = gsap.utils.toArray('.reveal:not(.revealed)');
    reveal.forEach((element) => {
      gsap.fromTo(element, { y: 28, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
      });
      element.classList.add('revealed');
    });
    return () => {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [reduced]);
  return null;
}

export function CustomCursor() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || window.matchMedia('(pointer: coarse)').matches) return undefined;
    const node = ref.current;
    const move = (event) => {
      node.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
      node.classList.toggle('cursor-active', Boolean(event.target.closest('a,button,input,select,textarea,[role="button"]')));
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [reduced]);
  if (reduced) return null;
  return <div ref={ref} className="custom-cursor" aria-hidden="true" />;
}

export function FlyToCart() {
  const [flight, setFlight] = useState(null);
  useEffect(() => {
    const handle = (event) => {
      const { x, y } = event.detail;
      const id = Date.now() + Math.random();
      setFlight({ id, x, y });
      window.setTimeout(() => setFlight((current) => current?.id === id ? null : current), 720);
    };
    window.addEventListener('nexus:fly-to-cart', handle);
    return () => window.removeEventListener('nexus:fly-to-cart', handle);
  }, []);
  return <AnimatePresence>{flight && <motion.span className="fly-to-cart" key={flight.id} initial={{ left: flight.x, top: flight.y, scale: 1, opacity: 1 }} animate={{ left: window.innerWidth - 74, top: 42, scale: 0.18, opacity: 0.2 }} exit={{ opacity: 0 }} transition={{ duration: 0.65, ease: [0.2, 0.8, 0.2, 1] }} />}</AnimatePresence>;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { count, setOpen } = useCart();
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link className="brand" to="/" aria-label="Nexus Laptops home">
          <span className="brand-symbol">N</span><span>NEXUS<span className="lime-text">.</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/shop">Explore</NavLink>
          <a href="/#categories">Categories</a>
          <a href="/#story">Technology</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="nav-actions">
          {user ? (
            <div className="account-actions">
              <Link className="nav-account" to={user.role === 'admin' ? '/admin' : '/orders'}>{user.role === 'admin' ? 'Dashboard' : 'Account'}</Link>
              <button className="icon-button" onClick={() => logout().catch((error) => window.alert(error.message))} aria-label="Sign out">↗</button>
            </div>
          ) : <Link className="nav-account" to="/login">Sign in</Link>}
          <button className="button button-lime nav-cta" onClick={() => setOpen(true)}>
            Bag <span className="bag-count">{count}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-cta reveal">
        <div>
          <p className="eyebrow dark-eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
          <h2>Find the machine<br />that moves you.</h2>
        </div>
        <Link className="button button-dark" to="/shop">Explore the collection <span>↗</span></Link>
      </div>
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="brand" to="/"><span className="brand-symbol">N</span><span>NEXUS<span className="lime-text">.</span></span></Link>
          <p>Tools for the way you think.<br />Built for whatever comes next.</p>
        </div>
        <div className="footer-column"><span>EXPLORE</span><Link to="/shop">All laptops</Link><a href="/#categories">Categories</a><Link to="/orders">Your orders</Link></div>
        <div className="footer-column"><span>SUPPORT</span><a href="/#faq">FAQs</a><a href="mailto:hello@nexuslaptops.example">Contact us</a><Link to="/cart">Shopping bag</Link></div>
        <div className="footer-note"><span>DESIGNED TO DO MORE.</span><p>© {new Date().getFullYear()} NEXUS LAPTOPS</p></div>
      </div>
    </footer>
  );
}

export function CartDrawer() {
  const { items, open, setOpen, update, remove, total } = useCart();
  const [actionError, setActionError] = useState('');
  const runAction = async (action) => {
    setActionError('');
    try { await action(); } catch (error) { setActionError(error.message); }
  };
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button className="drawer-backdrop" aria-label="Close cart" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="cart-drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }} aria-label="Shopping bag">
            <div className="drawer-head"><div><p className="eyebrow">YOUR BAG</p><h2>Good choices.</h2></div><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close">×</button></div>
            <div className="drawer-items">
              {actionError && <div className="notice error-notice">{actionError}</div>}
              {items.length ? items.map((item, index) => (
                <motion.div className="drawer-item" key={item.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}>
                  <div className="mini-product"><div className="mini-screen" /></div>
                  <div className="drawer-item-info"><strong>{item.name}</strong><span>{item.brand}</span><b>{money(item.price)}</b>
                    <div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => runAction(() => item.quantity > 1 ? update(item.id, item.quantity - 1) : remove(item.id))}>−</button><span>{item.quantity}</span><button aria-label="Increase quantity" disabled={item.quantity >= item.stock} onClick={() => runAction(() => update(item.id, item.quantity + 1))}>+</button></div>
                  </div>
                  <button className="remove-item" onClick={() => runAction(() => remove(item.id))} aria-label={`Remove ${item.name}`}>×</button>
                </motion.div>
              )) : <div className="empty-cart"><span>◌</span><h3>Your bag is taking a breather.</h3><p>Discover something worth carrying.</p><Link className="button button-lime" to="/shop" onClick={() => setOpen(false)}>Explore laptops</Link></div>}
            </div>
            {items.length > 0 && <div className="drawer-bottom"><div><span>Subtotal</span><strong>{money(total)}</strong></div><p>Shipping and taxes calculated at checkout.</p><Link className="button button-lime full-button" to="/checkout" onClick={() => setOpen(false)}>Continue to checkout <span>↗</span></Link><Link className="drawer-cart-link" to="/cart" onClick={() => setOpen(false)}>View full bag</Link></div>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function ProductCard({ product, index = 0 }) {
  const { add } = useCart();
  const [adding, setAdding] = useState(false);
  const tilt = (event) => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    event.currentTarget.style.setProperty('--tilt-x', `${(0.5 - y) * 7}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${(x - 0.5) * 8}deg`);
    event.currentTarget.style.setProperty('--glow-x', `${x * 100}%`);
    event.currentTarget.style.setProperty('--glow-y', `${y * 100}%`);
  };
  const addToBag = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const point = { x: event.clientX, y: event.clientY };
    setAdding(true);
    try {
      await add(product.id);
      window.dispatchEvent(new CustomEvent('nexus:fly-to-cart', { detail: point }));
    } catch (error) { window.alert(error.message); }
    finally { setAdding(false); }
  };

  return (
    <motion.article className="product-card reveal" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ delay: Math.min(index % 4, 3) * 0.07, duration: 0.5 }}>
      <div className="product-card-shell" onMouseMove={tilt} onMouseLeave={(event) => { event.currentTarget.style.setProperty('--tilt-x', '0deg'); event.currentTarget.style.setProperty('--tilt-y', '0deg'); }}>
        <Link to={`/product/${product.id}`} className="product-card-link">
          <div className={`product-visual visual-${index % 4}`}>
            <div className="visual-orbit" />
            {product.image_url && <img className="product-hover-image" src={product.image_url} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
            <div className="product-laptop-art"><div className="art-screen"><span>N.</span></div><div className="art-base" /></div>
            <span className="category-tag">{product.category}</span>
            <span className="product-hover-label">VIEW DETAILS ↗</span>
          </div>
          <div className="product-card-details">
            <div className="product-card-title"><div><span className="product-brand">{product.brand}</span><h3>{product.name}</h3></div><strong>{money(product.price)}</strong></div>
            <div className="product-card-meta"><span>{product.specs?.Processor || 'High-performance processor'}</span><span>{product.specs?.RAM || '16GB'} RAM</span></div>
          </div>
        </Link>
        <div className="product-card-bottom"><span className="stock-status">{Number(product.stock) > 0 ? '● In stock' : '○ Sold out'}</span><button className="quick-add" onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.transform = `translate(${(event.clientX - bounds.left - bounds.width / 2) * 0.18}px,${(event.clientY - bounds.top - bounds.height / 2) * 0.18}px)`; }} onPointerLeave={(event) => { event.currentTarget.style.transform = ''; }} onClick={addToBag} disabled={!Number(product.stock) || adding} aria-label={`Add ${product.name} to bag`}>{adding ? '…' : '+'}</button></div>
      </div>
    </motion.article>
  );
}

export function ProductGrid({ products }) {
  return <div className="product-grid">{products.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}</div>;
}

export function MagneticLink({ to, className = '', children }) {
  const move = (event) => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - bounds.left - bounds.width / 2) * 0.1;
    const dy = (event.clientY - bounds.top - bounds.height / 2) * 0.1;
    event.currentTarget.style.transform = `translate3d(${dx}px,${dy}px,0)`;
  };
  return <Link to={to} className={className} onPointerMove={move} onPointerLeave={(event) => { event.currentTarget.style.transform = ''; }}>{children}</Link>;
}
