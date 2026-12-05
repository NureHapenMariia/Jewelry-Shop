import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../core/api.service';
import { errMsg, GRADIENTS } from '../core/labels';

@Component({
  selector: 'app-catalog',
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './catalog.page.html'
})
export class CatalogPage implements OnInit {
  private api = inject(ApiService);
  categories = signal<any[]>([]);
  alloys = signal<any[]>([]);
  items = signal<any[]>([]);
  f = { catalog_id: null as number | null, alloy_id: null as number | null, sort: '', q: '', available: false };

  grad = (n: number) => GRADIENTS[n % GRADIENTS.length];

  ngOnInit() {
    this.api.categories().subscribe(r => this.categories.set(r));
    this.api.alloys().subscribe(r => this.alloys.set(r));
    this.load();
  }
  pick(id: number | null) { this.f.catalog_id = id; this.load(); }
  
  error = signal('');
  private raw: any[] = [];

  load() {
    this.error.set('');
    this.api.catalog({ catalog_id: this.f.catalog_id, alloy_id: this.f.alloy_id, q: this.f.q,
                       available: this.f.available ? 1 : null }).subscribe({
      next: r => { this.raw = r; this.applySort(); },
      error: e => this.error.set(errMsg(e))
    });
  }

  applySort() {
    const has = (i: any) => i.price_from !== null && i.price_from !== undefined;
    const byName = (a: any, b: any) => String(a.name).localeCompare(String(b.name), 'uk');
    const avail = this.raw.filter(has), none = this.raw.filter(i => !has(i));
    const s = this.f.sort;
    if (s === 'price_asc') avail.sort((a, b) => Number(a.price_from) - Number(b.price_from));
    if (s === 'price_desc') avail.sort((a, b) => Number(b.price_from) - Number(a.price_from));
    if (s === 'name') { avail.sort(byName); none.sort(byName); }
    this.items.set([...avail, ...none]);
  }
}