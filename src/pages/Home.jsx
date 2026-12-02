import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import LaptopScene from '../components/LazyLaptopScene.jsx';
import { MagneticLink, ProductGrid } from '../components/SiteChrome.jsx';
import { api } from '../lib/api.js';

const categories = [
  { title: 'Gaming', detail: 'Built to go beyond the game.', symbol: '✳', className: 'category-gaming' },
  { title: 'Ultrabook', detail: 'Light on weight. Heavy on ideas.', symbol: '◈', className: 'category-ultra' },
  { title: 'Workstation', detail: 'Big thinking needs big power.', symbol: '⌘', className: 'category-work' },
  { title: 'Student', detail: 'Your next big thing starts here.', symbol: '↗', className: 'category-student' },
];
const faqs = [
  ['How do I choose the right laptop?', 'Start with how you work. Students and frequent travelers love Ultrabooks; creators and engineers get more room to work with Workstations; and Gaming machines are built for high-refresh performance.'],
  ['Are the products covered by a warranty?', 'Every laptop comes with the manufacturer warranty listed on its product page. Our support team can help you with setup, warranty questions, or finding the right configuration.'],
  ['How does shipping work?', 'Orders are carefully packed and shipped to the address you provide at checkout. You can follow your order status from the My Orders page after signing in.'],
  ['Can I change or cancel an order?', 'Reach out as soon as possible after placing an order. Your order status is visible from your account, and our team can help before it ships.'],
];

function AnimatedNumber({ value }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    let frame;
    const count = () => {
      if (reduced) {
        node.textContent = String(value);
        return;
      }
      const start = performance.now();
      const animate = (now) => {
        const progress = Math.min(1, (now - start) / 1100);
        node.textContent = String(Math.round(value * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    };
    if (!('IntersectionObserver' in window)) {
      count();
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      count();
      observer.disconnect();
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced, value]);
  return <span ref={ref}>0</span>;
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const storyRef = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    api('products?limit=4&sort=newest').then((result) => setProducts(result.products)).catch((reason) => setError(reason.message));
  }, []);
  useEffect(() => {
    if (reduced || !storyRef.current) return undefined;
    const section = storyRef.current;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 760px)', () => {
      const specs = gsap.utils.toArray('.story-spec');
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top top', end: '+=3300', scrub: 1, pin: true, anticipatePin: 1 },
      });
      timeline.to('.story-laptop', { rotateY: 210, rotateX: -8, scale: 1.08, duration: 1 });
      timeline.to('.story-laptop', { rotateY: 385, rotateX: 5, scale: 1, duration: 1 });
      timeline.to('.story-laptop', { rotateY: 570, rotateX: -3, scale: 1.05, duration: 1 });
      specs.forEach((spec, index) => {
        timeline.fromTo(spec, { opacity: 0.25, y: 12 }, { opacity: 1, y: 0, duration: 0.4 }, index * 0.75);
      });
      return () => timeline.scrollTrigger?.kill();
    });
    return () => mm.revert();
  }, [reduced]);

  return (
    <main>
      <section className="hero-section">
        <div className="hero-glow hero-glow-left" /><div className="hero-glow hero-glow-right" />
        <div className="hero-copy">
          <motion.div className="hero-kicker" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <span className="status-dot" /> THE NEXT MOVE IS YOURS
          </motion.div>
          <motion.h1 initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12, delayChildren: 0.35 } } }}>
            {['Power your', 'point of view.'].map((line) => <span className="headline-line" key={line}>{line.split(' ').map((word, index) => <motion.span key={word} variants={{ hidden: { opacity: 0, y: 40, rotateX: -30 }, visible: { opacity: 1, y: 0, rotateX: 0, transition: { duration: 0.75, ease: [0.2, 0.8, 0.2, 1] } } }} className={line === 'point of view.' && index === 2 ? 'headline-lime' : ''}>{word}&nbsp;</motion.span>)}</span>)}
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>A considered collection of laptops, made for wherever your ideas take you.</motion.p>
          <motion.div className="hero-actions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.12 }}>
            <MagneticLink to="/shop" className="button button-lime magnetic">Find your machine <span>↗</span></MagneticLink>
            <a href="#story" className="hero-text-link">Meet the collection <span>↓</span></a>
          </motion.div>
          <div className="hero-proof"><span className="avatar-stack"><i>N</i><i>+</i><i>✳</i></span><span>Thoughtfully picked.<br /><b>Ready for anything.</b></span></div>
        </div>
        <motion.div className="hero-product-wrap" initial={{ opacity: 0, scale: 0.8, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1.2, delay: 0.35, ease: 'easeOut' }}>
          <div className="hero-product-aura" />
          <LaptopScene className="hero-laptop" autoRotate />
          <div className="hero-floating-label label-one"><span>01 / PERFORMANCE</span><i>↗</i></div>
          <div className="hero-floating-label label-two"><i>✳</i><span>MADE FOR YOUR NEXT</span></div>
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        </motion.div>
        <div className="hero-footnote"><span>SCROLL TO EXPLORE</span><span className="scroll-line" /></div>
      </section>

      <div className="marquee reveal" aria-label="Leading laptop brands and components">
        <div className="marquee-track">{Array.from({ length: 2 }, (_, repeat) => <div className="marquee-group" key={repeat}><b>ASUS</b><i>✳</i><b>LENOVO</b><i>✳</i><b>APPLE</b><i>✳</i><b>DELL</b><i>✳</i><b>HP</b><i>✳</i><b>MSI</b><i>✳</i><b>INTEL CORE ULTRA</b><i>✳</i><b>GEFORCE RTX</b><i>✳</i></div>)}</div>
      </div>

      <section className="section-pad categories-section" id="categories">
        <div className="section-heading reveal"><div><p className="eyebrow"><span className="eyebrow-mark">✳</span> A MACHINE FOR EVERY MOMENT</p><h2>Browse by <span>category.</span></h2></div><Link className="text-link" to="/shop">Explore all laptops <span>↗</span></Link></div>
        <div className="category-grid">{categories.map((category, index) => <Link to={`/shop?category=${category.title}`} key={category.title} className={`category-card ${category.className} reveal`} style={{ transitionDelay: `${index * 70}ms` }}><span className="category-number">0{index + 1} / 04</span><span className="category-symbol">{category.symbol}</span><div><h3>{category.title}</h3><p>{category.detail}</p></div><span className="category-arrow">↗</span><div className="category-glow" /></Link>)}</div>
      </section>

      <section className="section-pad story-section" id="story" ref={storyRef}>
        <div className="story-heading reveal"><p className="eyebrow"><span className="eyebrow-mark">✳</span> ENGINEERED FOR WHAT'S NEXT</p><h2>Every detail.<br /><span>In its element.</span></h2><p>Performance isn't a spec sheet. It's that instant when everything just clicks.</p></div>
        <div className="story-stage">
          <div className="story-light" />
          <div className="story-laptop"><LaptopScene story /></div>
          <div className="story-steps">
            {[['01', 'PROCESSOR', 'The power to make impossible feel like a warm-up.'], ['02', 'GRAPHICS', 'A little more detail changes everything.'], ['03', 'MEMORY', 'Room for every tab, thought, and big idea.'], ['04', 'DISPLAY', 'Every color, exactly where it belongs.']].map(([number, title, copy]) => <div key={number} className="story-spec"><span>{number} — NEXUS PERFORMANCE</span><h3>{title}</h3><p>{copy}</p></div>)}
          </div>
          <div className="story-counter">SCROLL TO REVEAL <span>↓</span></div>
        </div>
      </section>

      <section className="section-pad featured-section">
        <div className="section-heading reveal"><div><p className="eyebrow"><span className="eyebrow-mark">✳</span> THE SHORTLIST</p><h2>Made for <span>more.</span></h2></div><Link className="text-link" to="/shop">See all laptops <span>↗</span></Link></div>
        {error ? <div className="notice error-notice reveal">{error}. Configure your database to load the collection.</div> : products.length ? <ProductGrid products={products} /> : <div className="loading-products"><span className="loader-dot" /> Gathering the good stuff</div>}
      </section>

      <section className="stats-strip section-pad reveal">
        <div><strong><AnimatedNumber value={12} /><span className="counter-suffix">+</span></strong><p>HAND-PICKED MACHINES</p></div><div><strong><AnimatedNumber value={4} /></strong><p>WAYS TO FIND YOUR FLOW</p></div><div><strong>∞</strong><p>WAYS TO MAKE IT YOURS</p></div><div className="stats-note"><span>BUILT AROUND YOU.</span><p>Small details. Big difference.</p></div>
      </section>

      <section className="section-pad faq-section" id="faq">
        <div className="faq-intro reveal"><p className="eyebrow"><span className="eyebrow-mark">✳</span> GOOD TO KNOW</p><h2>A few things,<br /><span>answered.</span></h2><p>Still wondering? <a href="mailto:hello@nexuslaptops.example">Talk to a real person ↗</a></p></div>
        <div className="faq-list">{faqs.map(([question, answer], index) => <div className={`faq-item reveal ${openFaq === index ? 'faq-open' : ''}`} key={question}><button onClick={() => setOpenFaq(openFaq === index ? -1 : index)} aria-expanded={openFaq === index}><span><i>0{index + 1}</i>{question}</span><b>{openFaq === index ? '−' : '+'}</b></button>{openFaq === index && <p>{answer}</p>}</div>)}</div>
      </section>
    </main>
  );
}
