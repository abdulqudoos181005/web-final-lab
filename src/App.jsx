import { AnimatePresence, motion } from 'framer-motion';
import { MotionConfig } from 'framer-motion';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CartDrawer, CustomCursor, FlyToCart, Footer, MotionSetup, Navbar, Preloader } from './components/SiteChrome.jsx';
import Home from './pages/Home.jsx';
import {
  AdminDashboard, AuthPage, CartPage, Checkout, MyOrders, NotFound,
  OrderSuccess, ProductDetail, Shop,
} from './pages/Pages.jsx';

function PageTransition({ children }) {
  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }}>{children}</motion.div>;
}

export default function App() {
  const location = useLocation();
  return (
    <MotionConfig reducedMotion="user">
      <Preloader />
      <MotionSetup />
      <CustomCursor />
      <FlyToCart />
      <Navbar />
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-success/:id" element={<OrderSuccess />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </PageTransition>
      </AnimatePresence>
      <Footer />
      <CartDrawer />
    </MotionConfig>
  );
}
