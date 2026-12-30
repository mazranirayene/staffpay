import { Injectable, computed, effect, signal } from '@angular/core';
import { Dict, Lang, translations } from './translations';

const LANG_KEY = 'sp_lang';
const LOCALES: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', ro: 'ro-RO' };

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly _lang = signal<Lang>(this.initialLang());
  readonly lang = this._lang.asReadonly();
  readonly t = computed<Dict>(() => translations[this._lang()]);
  readonly locale = computed<string>(() => LOCALES[this._lang()]);

  constructor() {
    effect(() => {
      document.documentElement.lang = this._lang();
    });
  }

  private initialLang(): Lang {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'fr' || saved === 'en' || saved === 'ro') return saved;
    } catch {
      // ignore storage errors
    }
    return 'fr';
  }

  set(lang: Lang): void {
    this._lang.set(lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }
}
