import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Job } from './models';

@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/jobs';

  list(): Observable<Job[]> {
    return this.http.get<Job[]>(this.base);
  }

  create(name: string): Observable<Job> {
    return this.http.post<Job>(this.base, { name });
  }

  update(id: string, name: string): Observable<Job> {
    return this.http.put<Job>(`${this.base}/${id}`, { name });
  }

  remove(id: string): Observable<{ message: string; id: string }> {
    return this.http.delete<{ message: string; id: string }>(`${this.base}/${id}`);
  }
}
