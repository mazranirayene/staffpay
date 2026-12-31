import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { User } from './models';

const TOKEN_KEY = 'sp_token';
const USER_KEY = 'sp_user';

interface LoginResponse {
  token: string;
  user: User;
}

export interface AccountUpdate {
  email?: string;
  currentPassword: string;
  newPassword?: string;
}

function readUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _user = signal<User | null>(readUser());
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._user() && !!this.token);

  get token(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap((res) => {
        try {
          localStorage.setItem(TOKEN_KEY, res.token);
          localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        } catch {
          // ignore storage errors
        }
        this._user.set(res.user);
      })
    );
  }

  updateAccount(payload: AccountUpdate): Observable<LoginResponse> {
    return this.http.put<LoginResponse>('/api/auth/account', payload).pipe(
      tap((res) => {
        try {
          localStorage.setItem(TOKEN_KEY, res.token);
          localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        } catch {
          // ignore storage errors
        }
        this._user.set(res.user);
      })
    );
  }

  logout(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore storage errors
    }
    this._user.set(null);
    this.router.navigate(['/login']);
  }
}
