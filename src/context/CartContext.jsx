import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    const result = await api('cart');
    setItems(result.items);
  }, [user]);

  useEffect(() => {
    refresh().catch((error) => console.error('Could not load cart:', error));
  }, [refresh]);

  const add = async (productId, quantity = 1) => {
    if (!user) throw new Error('Sign in to add items to your cart.');
    await api('cart', { method: 'POST', body: { productId, quantity } });
    await refresh();
    setOpen(true);
  };
  const update = async (itemId, quantity) => {
    await api('cart', { method: 'PUT', body: { itemId, quantity } });
    await refresh();
  };
  const remove = async (itemId) => {
    await api('cart', { method: 'DELETE', body: { itemId } });
    await refresh();
  };
  const value = useMemo(() => ({
    items, open, setOpen, refresh, add, update, remove,
    count: items.reduce((sum, item) => sum + Number(item.quantity), 0),
    total: items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0),
  }), [items, open, refresh]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
