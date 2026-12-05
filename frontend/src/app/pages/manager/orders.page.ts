import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { STATUS_LABELS, errMsg } from '../../core/labels';

@Component({
  selector: 'app-orders',
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './orders.page.html'
})
export class OrdersPage implements OnInit {
  private api = inject(ApiService);
  orders = signal<any[]>([]);
  filter = '';
  open = signal<number | null>(null);
  detail = signal<any>(null);
  ok = signal('');
  err = signal('');
  statuses = Object.keys(STATUS_LABELS);
  label = (s: string) => STATUS_LABELS[s] ?? s;

  ngOnInit() { this.load(); }

  load() { this.api.allOrders(this.filter || undefined).subscribe(r => this.orders.set(r)); }

  toggle(id: number) {
    if (this.open() === id) { this.open.set(null); return; }
    this.open.set(id); this.detail.set(null);
    this.api.order(id).subscribe(r => this.detail.set(r));
  }

  // UPDATE: процедура UpdateOrderStatus
  // відхилення/скасування повертає вироби в наявність, «виконане» робить їх проданими
  changeStatus(o: any, status: string) {
    this.ok.set(''); this.err.set('');
    this.api.setStatus(o.order_id, status).subscribe({
      next: () => { this.ok.set(`Замовлення №${o.order_id}: ${this.label(status)}`); this.load(); },
      error: e => { this.err.set(errMsg(e)); this.load(); }
    });
  }
}