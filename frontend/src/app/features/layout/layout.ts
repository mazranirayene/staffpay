import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideBriefcase,
  LucideCalendarCheck,
  LucideChevronDown,
  LucideFileText,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMenu,
  LucideSettings,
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
    LucideBriefcase,
    LucideCalendarCheck,
    LucideChevronDown,
    LucideFileText,
    LucideLayoutDashboard,
    LucideLogOut,
    LucideMenu,
    LucideSettings,
    LucideX,
  ],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeUserMenu()',
  },
  template: `
    <div class="shell">
      <aside class="sidebar" [class.open]="drawer()">
        <div class="brand">
          <img src="/logo.webp" alt="Util Building 2006 SRL" class="brand-logo" />
          <div class="brand-text">
            <span class="brand-name">Util Building 2006 SRL</span>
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
          <div class="user-wrap">
            <button
              type="button"
              class="user-box"
              [class.open]="userMenu()"
              (click)="toggleUserMenu()"
              aria-haspopup="menu"
              [attr.aria-expanded]="userMenu()"
            >
              <span class="avatar avatar-sm">{{ initials() }}</span>
              <div class="user-meta">
                <span class="user-name">{{ auth.user()?.name || 'Administrator' }}</span>
                <span class="user-email">{{ auth.user()?.email }}</span>
              </div>
              <svg class="user-chev" lucideChevronDown [size]="16"></svg>
            </button>
            @if (userMenu()) {
              <div class="user-menu" role="menu">
                <a routerLink="/jobs" role="menuitem" (click)="closeUserMenu()">
                  <svg lucideBriefcase [size]="16"></svg>
                  <span>{{ t().nav.jobs }}</span>
                </a>
                <a routerLink="/settings" role="menuitem" (click)="closeUserMenu()">
                  <svg lucideSettings [size]="16"></svg>
                  <span>{{ t().nav.settings }}</span>
                </a>
              </div>
            }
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
            <span>Util Building 2006 SRL</span>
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

      .brand-text {
        min-width: 0;
      }

      .brand-name {
        display: block;
        font-weight: 800;
        font-size: 15px;
        letter-spacing: -0.02em;
        line-height: 1.2;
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

      .user-wrap {
        position: relative;
      }

      .user-box {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 8px;
        min-width: 0;
        border: 1px solid transparent;
        border-radius: 11px;
        background: transparent;
        color: var(--text);
        font: inherit;
        text-align: left;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
      }

      .user-box:hover,
      .user-box.open {
        background: var(--surface-2);
        border-color: var(--border);
      }

      .user-chev {
        margin-left: auto;
        flex-shrink: 0;
        color: var(--text-muted);
        transition: transform 0.18s ease;
      }

      .user-box.open .user-chev {
        transform: rotate(180deg);
        color: var(--primary);
      }

      .user-menu {
        position: absolute;
        left: 0;
        right: 0;
        bottom: calc(100% + 8px);
        z-index: 70;
        padding: 6px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 12px;
        box-shadow: var(--shadow-lg);
        animation: user-menu-in 0.16s ease;
      }

      .user-menu a {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 10px;
        border-radius: 9px;
        color: var(--text);
        font-weight: 600;
        font-size: 13.5px;
        transition: background-color 0.12s ease, color 0.12s ease;
      }

      .user-menu a:hover {
        background: var(--primary-soft);
        color: var(--primary);
      }

      @keyframes user-menu-in {
        from {
          opacity: 0;
          transform: translateY(4px) scale(0.97);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }

      .user-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
        flex: 1;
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
        font-size: 14px;
        white-space: nowrap;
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

      @media (max-width: 560px) {
        .topbar-brand span {
          display: none;
        }
      }

      @media (max-width: 430px) {
        .topbar {
          gap: 8px;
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
  protected readonly userMenu = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly initials = computed(() => {
    const u = this.auth.user();
    if (!u) return 'AD';
    const source = u.name || u.email || '';
    const parts = source.trim().split(/\s+/).filter(Boolean);
    const res = parts.length >= 2 ? parts[0].charAt(0) + parts[1].charAt(0) : source.slice(0, 2);
    return res.toUpperCase();
  });

  toggleUserMenu(): void {
    this.userMenu.update((v) => !v);
  }

  closeUserMenu(): void {
    this.userMenu.set(false);
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.userMenu()) return;
    const target = event.target as Node;
    const wrap = this.host.nativeElement.querySelector('.user-wrap');
    if (wrap && !wrap.contains(target)) {
      this.userMenu.set(false);
    }
  }

  logout(): void {
    this.userMenu.set(false);
    this.auth.logout();
  }
}
