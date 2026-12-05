import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

const API = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  // каталог
  categories() { return this.http.get<any[]>(`${API}/catalog/categories`); }
  alloys() { return this.http.get<any[]>(`${API}/catalog/alloys`); }
  catalog(filters: Record<string, any>) {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== null && v !== '' && v !== undefined) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${API}/catalog`, { params });
  }
  jewelry(articul: number) { return this.http.get<any>(`${API}/catalog/${articul}`); }
  jewelrySales(articul: number) { return this.http.get<any[]>(`${API}/catalog/${articul}/sales`); }

  // функції БД
  inStock(articul: number) { return this.http.get<{ result: string }>(`${API}/functions/in-stock/${articul}`); }
  topOrders(articul: number) { return this.http.get<any[]>(`${API}/functions/top-orders/${articul}`); }

  // замовлення (клієнт і гість)
  createOrder(body: any) { return this.http.post<{ order_id: number }>(`${API}/orders`, body); }
  myOrders() { return this.http.get<any[]>(`${API}/orders/my`); }
  order(id: number) { return this.http.get<any>(`${API}/orders/${id}`); }
  cancelOrder(id: number) { return this.http.post(`${API}/orders/${id}/cancel`, {}); }

  // менеджер: замовлення
  stats() { return this.http.get<any>(`${API}/orders/stats`); }
  allOrders(status?: string) { return this.http.get<any[]>(`${API}/orders`, { params: status ? { status } : {} }); }
  setStatus(id: number, status: string) { return this.http.patch(`${API}/orders/${id}/status`, { status }); }

  // менеджер: прикраси (CRUD моделей)
  models() { return this.http.get<any[]>(`${API}/stock/models`); }
  addJewelry(b: any) { return this.http.post<any>(`${API}/stock/jewelry`, b); }
  updateJewelry(articul: number, b: any) { return this.http.put(`${API}/stock/jewelry/${articul}`, b); }
  deleteJewelry(articul: number) { return this.http.delete(`${API}/stock/jewelry/${articul}`); }

  // менеджер: сток (CRUD екземплярів)
  stock(q = '', status = '') { return this.http.get<any[]>(`${API}/stock`, { params: { q, status } }); }
  addUnit(b: any) { return this.http.post<any>(`${API}/stock/units`, b); }
  updateUnit(id: number, b: any) { return this.http.put(`${API}/stock/units/${id}`, b); }
  deleteUnit(id: number) { return this.http.delete(`${API}/stock/units/${id}`); }

    // менеджер: знижка (процедури SetJewelryDiscount і SetCatalogDiscount)
  setJewelryDiscount(articul: number, percent: number) {
    return this.http.put(`${API}/stock/jewelry/${articul}/discount`, { percent });
  }
  discount(catalog_id: number, percent: number) {
    return this.http.post<any>(`${API}/stock/discount`, { catalog_id, percent });
  }

  trackOrder(order_id: number, email: string) { return this.http.post<any>(`${API}/orders/track`, { order_id, email }); }
  cancelTracked(order_id: number, email: string) { return this.http.post(`${API}/orders/track/cancel`, { order_id, email }); }
}