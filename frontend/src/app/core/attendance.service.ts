import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AttendanceDay, AttendanceStatus } from './models';

export interface AttendanceEntry {
  employee: string;
  status: AttendanceStatus;
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/attendance';

  getByDate(date: string): Observable<AttendanceDay> {
    const params = new HttpParams().set('date', date);
    return this.http.get<AttendanceDay>(this.base, { params });
  }

  save(date: string, entries: AttendanceEntry[]): Observable<AttendanceDay> {
    return this.http.post<AttendanceDay>(this.base, { date, entries });
  }
}
