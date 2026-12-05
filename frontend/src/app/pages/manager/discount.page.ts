import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { errMsg } from '../../core/labels';

@Component({
  selector: 'app-discount',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './discount.page.html'
})
export class DiscountPage implements OnInit {
  private api = inject(ApiService);
  models = signal<any[]>([]);
  cats = signal<any[]>([]);
  draft: Record<number, number | null> = {};  
  catalog_id: number | null = null;
  catPercent: number | null = null;
  ok = signal('');
  err = signal('');

  ngOnInit() {
    this.load();
    this.api.categories().subscribe(r => this.cats.set(r));
  }

  load() {
    this.api.models().subscribe(r => {
      this.models.set(r);
      r.forEach(m => this.draft[m.articul] = Number(m.discount_percent));
    });
  }

  setModel(m: any, percent: number | null) {
    this.ok.set(''); this.err.set('');
    this.api.setJewelryDiscount(m.articul, percent as number).subscribe({
      next: () => {
        this.ok.set(percent ? `Знижку ${percent}% встановлено: «${m.name}»` : `Знижку знято: «${m.name}»`);
        this.load();
      },
      error: e => this.err.set(errMsg(e))
    });
  }

  setCategory() {
    this.ok.set(''); this.err.set('');
    this.api.discount(this.catalog_id!, this.catPercent!).subscribe({
      next: r => { this.ok.set(`Знижку встановлено, змінено моделей: ${r.updated}`); this.load(); },
      error: e => this.err.set(errMsg(e))
    });
  }
}