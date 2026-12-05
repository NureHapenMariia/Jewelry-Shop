import { Injectable } from '@angular/core';

export interface GuestRef { order_id: number; email: string; }

@Injectable({ providedIn: 'root' })
export class GuestOrdersService {
  private key = 'guestOrders';
  list(): GuestRef[] { return JSON.parse(localStorage.getItem(this.key) || '[]'); }
  add(ref: GuestRef) {
    const rest = this.list().filter(r => r.order_id !== ref.order_id);
    localStorage.setItem(this.key, JSON.stringify([ref, ...rest]));
  }
}