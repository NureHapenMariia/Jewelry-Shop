import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { GRADIENTS } from '../core/labels';

@Component({
  selector: 'app-product',
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './product.page.html'
})
export class ProductPage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  auth = inject(AuthService);
  cart = inject(CartService);

  item = signal<any>(null);
  stock = signal('');          // результат скалярної функції
  idx = signal(0);             // індекс вибраного розміру
  qty = 1;

  grad = (n: number) => GRADIENTS[n % GRADIENTS.length];

  ngOnInit() {
    const articul = Number(this.route.snapshot.paramMap.get('articul'));
    this.api.jewelry(articul).subscribe(r => {
      this.item.set(r);
      const first = r.sizes.findIndex((s: any) => s.available > 0);
      this.idx.set(first < 0 ? 0 : first);
    });
    this.api.inStock(articul).subscribe(r => this.stock.set(r.result));
  }

  current() { return this.item()?.sizes?.[this.idx()] ?? null; }

  // вільні екземпляри вибраного розміру (яких ще немає в кошику), від дешевшого
  free(): any[] {
    const p = this.item(), c = this.current();
    if (!p || !c) return [];
    return p.units
      .filter((u: any) => u.size === c.size && !this.cart.has(u.unit_id))
      .sort((a: any, b: any) => a.price - b.price);
  }
  inCart() {
    const p = this.item(), c = this.current();
    if (!p || !c) return 0;
    return this.cart.items().filter(i => i.articul === p.articul && i.size === c.size).length;
  }
  priceVaries() { const f = this.free(); return f.length > 1 && f[0].price !== f[f.length - 1].price; }

  select(i: number) { this.idx.set(i); this.qty = 1; }

  add() {
    const p = this.item(), list = this.free();
    const n = Math.min(Math.max(1, Number(this.qty) || 1), list.length);
    list.slice(0, n).forEach(u =>
      this.cart.add({ unit_id: u.unit_id, articul: p.articul, name: p.name, size: u.size, price: u.price }));
    this.qty = 1;
  }
}