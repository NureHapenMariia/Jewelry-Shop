import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { STATUS_LABELS } from '../../core/labels';

@Component({
  selector: 'app-overview',
  imports: [DecimalPipe, DatePipe, RouterLink],
  templateUrl: './overview.page.html'
})
export class OverviewPage implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  stats = signal<any>(null);
  recent = signal<any[]>([]);
  max = computed(() => Math.max(1, ...(this.stats()?.by_category ?? []).map((c: any) => c.cnt)));
  label = (s: string) => STATUS_LABELS[s] ?? s;

  ngOnInit() {
    this.api.stats().subscribe(s => this.stats.set(s));
    this.api.allOrders().subscribe(r => this.recent.set(r.slice(0, 5)));
  }
}