import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { GRADIENTS, UNIT_LABELS, errMsg } from '../../core/labels';

@Component({
  selector: 'app-stock',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './stock.page.html'
})
export class StockPage implements OnInit {
  private api = inject(ApiService);
  units = signal<any[]>([]);
  q = '';
  status = '';
  showForm = signal(false);
  editId = signal<number | null>(null);
  f: any = this.empty();
  ok = signal('');
  err = signal('');

  statusText = UNIT_LABELS;
  grad = (n: number) => GRADIENTS[n % GRADIENTS.length];
  private empty() { return { articul: null, size: null, weight: null, barcode: '' }; }

  ngOnInit() { this.load(); }

  // READ: пошук за артикулом, штрихкодом або назвою
  load() { this.api.stock(this.q, this.status).subscribe(r => this.units.set(r)); }

  // CREATE
  openAdd() { this.editId.set(null); this.f = this.empty(); this.ok.set(''); this.err.set(''); this.showForm.set(true); }

  // UPDATE
  openEdit(u: any) {
    this.editId.set(u.unit_id);
    this.f = { articul: u.articul, size: u.size, weight: u.weight, barcode: u.barcode };
    this.ok.set(''); this.err.set(''); this.showForm.set(true);
  }

  save() {
    this.ok.set(''); this.err.set('');
    const body = { articul: this.f.articul, size: this.f.size ?? null, weight: this.f.weight, barcode: this.f.barcode || null };
    const id = this.editId();
    const req = id !== null ? this.api.updateUnit(id, body) : this.api.addUnit(body);
    req.subscribe({
      next: () => { this.ok.set(id !== null ? 'Екземпляр оновлено' : 'Екземпляр додано в сток'); this.showForm.set(false); this.load(); },
      error: e => this.err.set(errMsg(e))
    });
  }

  // DELETE (процедура DeleteUnit не дозволить видалити екземпляр із замовлення)
  remove(u: any) {
    if (!confirm(`Видалити екземпляр ${u.barcode}?`)) return;
    this.ok.set(''); this.err.set('');
    this.api.deleteUnit(u.unit_id).subscribe({
      next: () => { this.ok.set('Екземпляр видалено'); this.load(); },
      error: e => this.err.set(errMsg(e))
    });
  }
}