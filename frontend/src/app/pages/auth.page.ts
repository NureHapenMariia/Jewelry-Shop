import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errMsg } from '../core/labels';

@Component({
  selector: 'app-auth',
  imports: [FormsModule],
  templateUrl: './auth.page.html'
})
export class AuthPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  mode = signal<'login' | 'register'>('login');
  error = signal('');
  f = { user_name: '', surname: '', phone: '', email: '', password: '' };

  toggle() { this.error.set(''); this.mode.set(this.mode() === 'login' ? 'register' : 'login'); }

  submit() {
    this.error.set('');
    if (this.mode() === 'register') {
      this.auth.register(this.f).subscribe({
        next: () => this.login(),
        error: e => this.error.set(errMsg(e))
      });
    } else this.login();
  }

  private login() {
    this.auth.login(this.f.email, this.f.password).subscribe({
      next: s => this.router.navigate([s.role === 'manager' ? '/manager' : '/']),
      error: e => this.error.set(errMsg(e))
    });
  }
}