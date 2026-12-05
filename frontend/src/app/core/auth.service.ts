import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

const API = 'http://localhost:3000/api';
interface Session { token: string; role: string; name: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _session = signal<Session | null>(JSON.parse(localStorage.getItem('session') || 'null'));
  session = this._session.asReadonly();
  isLoggedIn = computed(() => !!this._session());
  role = computed(() => this._session()?.role ?? null);

  constructor(private http: HttpClient) {}

  login(email: string, password: string) {
    return this.http.post<Session>(`${API}/auth/login`, { email, password }).pipe(
      tap(s => { localStorage.setItem('session', JSON.stringify(s)); this._session.set(s); })
    );
  }
  register(data: any) { return this.http.post(`${API}/auth/register`, data); }
  me() { return this.http.get<any>(`${API}/auth/me`); }
  logout() { localStorage.removeItem('session'); this._session.set(null); }
  get token() { return this._session()?.token ?? null; }
}