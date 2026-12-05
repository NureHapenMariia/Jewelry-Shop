import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { errMsg } from '../core/labels';
import { GuestOrdersService } from '../core/guest-orders.service'

@Component({
  selector: 'app-cart',
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './cart.page.html'
})
export class CartPage implements OnInit {
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  auth = inject(AuthService);
  cart = inject(CartService);
  guest = inject(GuestOrdersService);
  error = signal('');
  busy = signal(false);
  doneId = signal<number | null>(null);
  f = { contact_name: '', contact_email: '', contact_phone: '', delivery_city: '', np_branch: '' };

  // зареєстрований користувач
  ngOnInit() {
    if (this.auth.role() === 'customer') {
      this.auth.me().subscribe(u => {
        this.f.contact_name = `${u.user_name} ${u.surname}`;
        this.f.contact_email = u.email;
        this.f.contact_phone = u.phone || '';
        this.cdr.markForCheck();
      });
    }
  }

  // виклик процедури CreateOrder
  submit() {
    this.error.set(''); this.busy.set(true);
    const body = { ...this.f, unit_ids: this.cart.items().map(i => i.unit_id) };
    this.api.createOrder(body).subscribe({
      next: r => {
        if (!this.auth.isLoggedIn()) this.guest.add({ order_id: r.order_id, email: this.f.contact_email });
        this.cart.clear(); this.doneId.set(r.order_id); this.busy.set(false);
      },
      error: e => { this.error.set(errMsg(e)); this.busy.set(false); }
    });
  }
}