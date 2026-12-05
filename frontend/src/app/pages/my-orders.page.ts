import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { GuestOrdersService } from '../core/guest-orders.service';
import { STATUS_LABELS, errMsg } from '../core/labels';

@Component({
  selector: 'app-my-orders',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './my-orders.page.html'
})
export class MyOrdersPage implements OnInit {
  private api = inject(ApiService);
  private guest = inject(GuestOrdersService);
  auth = inject(AuthService);

  orders = signal<any[]>([]);
  open = signal<number | null>(null);
  detail = signal<any>(null);
  error = signal('');
  label = (s: string) => STATUS_LABELS[s] ?? s;

  ngOnInit() { this.load(); }

  // зареєстрований: замовлення за токеном; гість: замовлення, збережені в цьому браузері (номер + email)
  load() {
    if (this.auth.isLoggedIn()) {
      this.api.myOrders().subscribe(r => this.orders.set(r));
      return;
    }
    const refs = this.guest.list();
    if (!refs.length) { this.orders.set([]); return; }
    forkJoin(refs.map(r => this.api.trackOrder(r.order_id, r.email).pipe(catchError(() => of(null)))))
      .subscribe(res => this.orders.set((res as any[]).filter(Boolean)));
  }

  toggle(o: any) {
    if (this.open() === o.order_id) { this.open.set(null); return; }
    this.open.set(o.order_id);
    if (this.auth.isLoggedIn()) {
      this.detail.set(null);
      this.api.order(o.order_id).subscribe(r => this.detail.set(r));
    } else {
      this.detail.set(o);     
    }
  }

  // скасування: процедура CancelOrder (лише зі статусом «Нове»)
  cancel(o: any) {
    this.error.set('');
    const req = this.auth.isLoggedIn()
      ? this.api.cancelOrder(o.order_id)
      : this.api.cancelTracked(o.order_id, o.contact_email);
    req.subscribe({ next: () => this.load(), error: e => this.error.set(errMsg(e)) });
  }
}