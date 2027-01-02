import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, shareReplay, tap, throwError } from 'rxjs';
import { Job } from './models';
import { Lang } from './translations';

export type JobLang = 'fr' | 'en' | 'ro';

export interface JobTranslations {
  fr: string;
  en: string;
  ro: string;
}

@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/jobs';

  private readonly _jobs = signal<Job[]>([]);
  private cache$: Observable<Job[]> | null = null;

  /** Jobs list, loaded once and shared by all pages. */
  list(): Observable<Job[]> {
    if (!this.cache$) {
      this.cache$ = this.http.get<Job[]>(this.base).pipe(
        tap((list) => this._jobs.set(list)),
        catchError((err: unknown) => {
          this.cache$ = null;
          return throwError(() => err);
        }),
        shareReplay(1)
      );
    }
    return this.cache$;
  }

  /** Name of a job in the given language, from the stored name. Falls back to the stored name. */
  label(name: string | null | undefined, lang: Lang): string {
    if (!name) return '';
    const job = this._jobs().find((j) => j.name === name);
    const tr = job && job.translations;
    return (tr && tr[lang]) || name;
  }

  /** Translated names shown for a job object in the given language. */
  labelOf(job: Job, lang: Lang): string {
    const tr = job && job.translations;
    return (tr && tr[lang]) || job.name;
  }

  /** Translates a job name from one language into the three languages. */
  translate(text: string, from: JobLang): Observable<JobTranslations> {
    return this.http.post<JobTranslations>(`${this.base}/translate`, { text, from });
  }

  create(translations: JobTranslations): Observable<Job> {
    return this.http.post<Job>(this.base, { translations }).pipe(
      tap((job) => this.store(job))
    );
  }

  update(id: string, translations: JobTranslations): Observable<Job> {
    return this.http.put<Job>(`${this.base}/${id}`, { translations }).pipe(
      tap((job) => {
        this.cache$ = null;
        this._jobs.update((list) => list.map((j) => (j._id === job._id ? job : j)));
      })
    );
  }

  remove(id: string): Observable<{ message: string; id: string }> {
    return this.http.delete<{ message: string; id: string }>(`${this.base}/${id}`).pipe(
      tap(() => {
        this.cache$ = null;
        this._jobs.update((list) => list.filter((j) => j._id !== id));
      })
    );
  }

  private store(job: Job): void {
    this.cache$ = null;
    this._jobs.update((list) => [...list, job]);
  }
}
