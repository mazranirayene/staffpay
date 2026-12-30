import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideCalendarCheck,
  LucideFileText,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMenu,
  LucideX,
} from '@lucide/angular';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LanguageSwitcher,
    ThemeToggle,
    LucideCalendarCheck,
    LucideFileText,
    LucideLayoutDashboard,
    LucideLogOut,
    LucideMenu,
    LucideX,
  ],
  template: `
    <div class="shell">
      <aside class="sidebar" [class.open]="drawer()">
        <div class="brand">
          <img src="/logo.webp" alt="StaffPay" class="brand-logo" />
          <div>
            <span class="brand-name">StaffPay</span>
            <span class="brand-sub">Staff &amp; Payroll</span>
          </div>
          <button type="button" class="btn-icon sidebar-close" (click)="drawer.set(false)" aria-label="Close">
            <svg lucideX [size]="18"></svg>
          </button>
        </div>

        <nav class="nav">
          <a routerLink="/dashboard" routerLinkActive="active" (click)="drawer.set(false)">
            <svg lucideLayoutDashboard [size]="18"></svg>
            <span>{{ t().nav.dashboard }}</span>
          </a>
          <a routerLink="/attendance" routerLinkActive="active" (click)="drawer.set(false)">
            <svg lucideCalendarCheck [size]="18"></svg>
            <span>{{ t().nav.attendance }}</span>
          </a>
          <a routerLink="/reports/generate" routerLinkActive="active" (click)="drawer.set(false)">
            <svg lucideFileText [size]="18"></svg>
            <span>{{ t().nav.generateReport }}</span>
          </a>
        </nav>

        <div class="sidebar-foot">
          <div class="user-box">
            <span class="avatar avatar-sm">{{ initials() }}</span>
            <div class="user-meta">
              <span class="user-name">{{ auth.user()?.name || 'Administrator' }}</span>
              <span class="user-email">{{ auth.user()?.email }}</span>
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-block" (click)="logout()">
            <svg lucideLogOut [size]="16"></svg>
            <span>{{ t().nav.logout }}</span>
          </button>
        </div>
      </aside>

      <div class="sidebar-overlay" [class.open]="drawer()" (click)="drawer.set(false)"></div>

      <div class="main">
        <header class="topbar">
          <button type="button" class="btn-icon menu-btn" (click)="drawer.set(true)" [attr.aria-label]="t().nav.menu">
            <svg lucideMenu [size]="20"></svg>
          </button>
          <div class="topbar-brand">
            <img src="/logo.webp" alt="" />
            <span>StaffPay</span>
          </div>
          <div class="topbar-right">
            <app-language-switcher />
            <app-theme-toggle />
            <span class="avatar avatar-sm">{{ initials() }}</span>
          </div>
        </header>

        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      .shell {
        display: flex;
        min-height: 100vh;
      }

      .sidebar {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        width: var(--sidebar-w);
        background: var(--surface);
        border-right: 1px solid var(--border);
        display: flex;
        flex-direction: column;
        padding: 18px 14px;
        z-index: 60;
        transition: transform 0.25s ease;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 4px 8px 18px;
      }

      .brand-logo {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        object-fit: contain;
        background: var(--surface-2);
        padding: 3px;
        border: 1px solid var(--border);
      }

      .brand-name {
        display: block;
        font-weight: 800;
        font-size: 18px;
        letter-spacing: -0.02em;
        line-height: 1.15;
      }

      .brand-sub {
        display: block;
        font-size: 10.5px;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.09em;
      }

      .sidebar-close {
        display: none;
        margin-left: auto;
      }

      .nav {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-top: 6px;
        flex: 1;
      }

      .nav a {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 11px 12px;
        border-radius: 11px;
        color: var(--text-muted);
        font-weight: 600;
        font-size: 14px;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .nav a:hover {
        background: var(--surface-2);
        color: var(--text);
      }

      .nav a.active {
        background: var(--primary-soft);
        color: var(--primary);
      }

      .sidebar-foot {
        border-top: 1px solid var(--border);
        padding-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .user-box {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 0 4px;
        min-width: 0;
      }

      .user-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .user-name {
        font-weight: 700;
        font-size: 13.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .user-email {
        font-size: 12px;
        color: var(--text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .main {
        flex: 1;
        margin-left: var(--sidebar-w);
        min-width: 0;
        display: flex;
        flex-direction: column;
        min-height: 100vh;
      }

      .topbar {
        position: sticky;
        top: 0;
        z-index: 40;
        height: 64px;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 0 26px;
        background: var(--bg);
        border-bottom: 1px solid var(--border);
      }

      .menu-btn {
        display: none;
      }

      .topbar-brand {
        display: none;
        align-items: center;
        gap: 8px;
        font-weight: 800;
        font-size: 17px;
      }

      .topbar-brand img {
        width: 30px;
        height: 30px;
        object-fit: contain;
        border-radius: 8px;
      }

      .topbar-right {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .content {
        padding: 26px;
        width: 100%;
        max-width: 1320px;
        margin: 0 auto;
      }

      .sidebar-overlay {
        display: none;
      }

      @media (max-width: 960px) {
        .sidebar {
          transform: translateX(-105%);
          box-shadow: var(--shadow-lg);
        }

        .sidebar.open {
          transform: translateX(0);
        }

        .sidebar-close {
          display: inline-flex;
        }

        .main {
          margin-left: 0;
        }

        .menu-btn {
          display: inline-flex;
        }

        .topbar-brand {
          display: inline-flex;
        }

        .topbar {
          padding: 0 14px;
        }

        .content {
          padding: 16px 14px 90px;
        }

        .sidebar-overlay.open {
          display: block;
          position: fixed;
          inset: 0;
          background: rgba(8, 15, 30, 0.5);
          z-index: 55;
        }
      }

      @media (max-width: 430px) {
        .topbar {
          gap: 8px;
        }

        .topbar-brand span {
          display: none;
        }

        .topbar-right {
          gap: 6px;
        }
      }
    `,
  ],
})
export class Layout {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly auth = inject(AuthService);
  protected readonly drawer = signal(false);

  protected readonly initials = computed(() => {
    const u = this.auth.user();
    if (!u) return 'AD';
    const source = u.name || u.email || '';
    const parts = source.trim().split(/\s+/).filter(Boolean);
    const res = parts.length >= 2 ? parts[0].charAt(0) + parts[1].charAt(0) : source.slice(0, 2);
    return res.toUpperCase();
  });

  logout(): void {
    this.auth.logout();
  }
}
