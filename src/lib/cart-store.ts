// Carrinho persistido em localStorage. Sem dependência de auth — qualquer
// visitante pode adicionar; auth só é exigida no checkout.

export type CartItem = {
  product_id: string;
  slug: string;
  name: string;
  image_url: string | null;
  unit_price: number;
  quantity: number;
};

const STORAGE_KEY = "gl1tch:cart:v1";

function safeWindow(): Window | null {
  return typeof window === "undefined" ? null : window;
}

export function readCart(): CartItem[] {
  const w = safeWindow();
  if (!w) return [];
  try {
    const raw = w.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  const w = safeWindow();
  if (!w) return;
  w.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  w.dispatchEvent(new CustomEvent("gl1tch:cart-changed"));
}

export function addToCart(item: Omit<CartItem, "quantity">, quantity = 1): void {
  const cart = readCart();
  const idx = cart.findIndex((c) => c.product_id === item.product_id);
  if (idx >= 0) {
    cart[idx].quantity += quantity;
  } else {
    cart.push({ ...item, quantity });
  }
  writeCart(cart);
}

export function updateQuantity(productId: string, quantity: number): void {
  const cart = readCart();
  const idx = cart.findIndex((c) => c.product_id === productId);
  if (idx < 0) return;
  if (quantity <= 0) {
    cart.splice(idx, 1);
  } else {
    cart[idx].quantity = quantity;
  }
  writeCart(cart);
}

export function removeFromCart(productId: string): void {
  updateQuantity(productId, 0);
}

export function clearCart(): void {
  writeCart([]);
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((acc, it) => acc + it.unit_price * it.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((acc, it) => acc + it.quantity, 0);
}
