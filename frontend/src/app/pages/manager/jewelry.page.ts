import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { GRADIENTS, STATUS_LABELS, errMsg } from '../../core/labels';

@Component({
  selector: 'app-jewelry',
  imports: [FormsModule, DecimalPipe, DatePipe],
  templateUrl: './jewelry.page.html'
})
export class JewelryPage implements OnInit {
  private api = inject(ApiService);

  models = signal<any[]>([]);
  q = signal('');
  filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    return !q ? this.models()
      : this.models().filter(j => String(j.articul) === q || String(j.name).toLowerCase().includes(q));
  });
  cats = signal<any[]>([]);
  alloys = signal<any[]>([]);

  showForm = signal(false);
  m: any = this.empty();

  opened = signal<any>(null);     // рядок, для якого відкрито вікно деталей
  detail = signal<any>(null);     // повні дані: ціна за грам, екземпляри з цінами
  stockCount = signal<number | string>('…');
  topOrders = signal<any[]>([]);
  sales = signal<any[]>([]);

  ok = signal('');
  err = signal('');
  statusLabel = (s: string) => STATUS_LABELS[s] ?? s;
  grad = (n: number) => GRADIENTS[n % GRADIENTS.length];
  alloyCost = (u: any, d: any) => u.weight * d.price_per_gram;
  private empty() { return { articul: null, name: '', catalog_id: null, alloy_id: null, work_price: null, description: '' }; }

  ngOnInit() {
    this.load();
    this.api.categories().subscribe(r => this.cats.set(r));
    this.api.alloys().subscribe(r => this.alloys.set(r));
  }

  // READ
  load() { this.api.models().subscribe(r => this.models.set(r)); }

  openDetail(j: any) {
    this.opened.set(j); this.detail.set(null);
    this.stockCount.set('…'); this.topOrders.set([]); this.sales.set([]);
    this.api.jewelry(j.articul).subscribe(r => this.detail.set(r));              // модель, ціна за грам, екземпляри
    this.api.inStock(j.articul).subscribe(r => this.stockCount.set(r.result));   // скалярна функція
    this.api.topOrders(j.articul).subscribe(r => this.topOrders.set(r));         // таблична функція
    this.api.jewelrySales(j.articul).subscribe(r => this.sales.set(r));          // повʼязані таблиці
  }
  close() { this.opened.set(null); this.detail.set(null); }

  // CREATE
  openNew() { this.m = this.empty(); this.ok.set(''); this.err.set(''); this.showForm.set(true); }

  // UPDATE
  openEdit(j: any) { this.m = { ...j }; this.ok.set(''); this.err.set(''); this.showForm.set(true); }

  save() {
    this.ok.set(''); this.err.set('');
    const body = { name: this.m.name, catalog_id: this.m.catalog_id, alloy_id: this.m.alloy_id,
                   work_price: this.m.work_price, description: this.m.description };
    const edit = !!this.m.articul;
    const req = edit ? this.api.updateJewelry(this.m.articul, body) : this.api.addJewelry(body);
    req.subscribe({
      next: (r: any) => {
        this.ok.set(edit ? 'Зміни збережено' : `Прикрасу додано, артикул ${r?.articul}. Додайте екземпляри у «Сток».`);
        this.showForm.set(false); this.close(); this.load();
      },
      error: e => this.err.set(errMsg(e))
    });
  }

  // DELETE
  remove(j: any) {
    if (!confirm(`Видалити «${j.name}» (арт. ${j.articul})?`)) return;
    this.ok.set(''); this.err.set('');
    this.api.deleteJewelry(j.articul).subscribe({
      next: () => { this.ok.set('Прикрасу видалено'); this.close(); this.load(); },
      error: e => this.err.set(errMsg(e))
    });
  }
}