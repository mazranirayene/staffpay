import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Report, ReportPage } from './models';

export interface ReportListParams {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  list(employeeId: string, params: ReportListParams = {}): Observable<ReportPage> {
    let httpParams = new HttpParams();
    if (params.from) httpParams = httpParams.set('from', params.from);
    if (params.to) httpParams = httpParams.set('to', params.to);
    if (params.page) httpParams = httpParams.set('page', String(params.page));
    if (params.limit) httpParams = httpParams.set('limit', String(params.limit));
    return this.http.get<ReportPage>(`${this.base}/employees/${employeeId}/reports`, { params: httpParams });
  }

  generate(employeeId: string, startDate: string, endDate: string): Observable<{ report: Report; existed: boolean }> {
    return this.http.post<{ report: Report; existed: boolean }>(`${this.base}/employees/${employeeId}/reports`, {
      startDate,
      endDate,
    });
  }

  get(id: string): Observable<Report> {
    return this.http.get<Report>(`${this.base}/reports/${id}`);
  }

  update(id: string, startDate: string, endDate: string): Observable<Report> {
    return this.http.put<Report>(`${this.base}/reports/${id}`, { startDate, endDate });
  }

  refresh(id: string): Observable<Report> {
    return this.http.post<Report>(`${this.base}/reports/${id}/refresh`, {});
  }

  remove(id: string): Observable<{ message: string; id: string }> {
    return this.http.delete<{ message: string; id: string }>(`${this.base}/reports/${id}`);
  }

  downloadPdf(id: string, lang: string): Observable<HttpResponse<Blob>> {
    const params = new HttpParams().set('lang', lang);
    return this.http.get(`${this.base}/reports/${id}/pdf`, { params, observe: 'response', responseType: 'blob' });
  }
}
