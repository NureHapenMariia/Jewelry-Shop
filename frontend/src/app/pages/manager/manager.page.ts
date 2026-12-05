import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-manager',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './manager.page.html'
})
export class ManagerPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  auth = inject(AuthService);
  stats = signal<any>(null);

  ngOnInit() {
    this.loadStats();
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadStats());
  }

  loadStats() {
    if (this.auth.role() !== 'manager') return;      
    this.api.stats().subscribe({
      next: s => this.stats.set(s),
      error: () => this.stats.set(null)
    });
  }
}