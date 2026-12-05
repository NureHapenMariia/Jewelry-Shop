import { Injectable, signal, computed } from '@angular/core';

export interface CartItem { unit_id: number; articul: number; name: string; size: number | null; price: number; }

@Injectable({ providedIn: 'root' })
export class CartService {
  private _items = signal<CartItem[]>(JSON.parse(localStorage.getItem('cart') || '[]'));
  items = this._items.asReadonly();
  count = computed(() => this._items().length);
  total = computed(() => this._items().reduce((s, i) => s + Number(i.price), 0));

  has(id: number) { return this._items().some(i => i.unit_id === id); }
  add(item: CartItem) { if (!this.has(item.unit_id)) this.save([...this._items(), item]); }
  remove(id: number) { this.save(this._items().filter(i => i.unit_id !== id)); }
  clear() { this.save([]); }
  private save(v: CartItem[]) { this._items.set(v); localStorage.setItem('cart', JSON.stringify(v)); }
}