import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocType, Employee, EmployeeDetailResponse, EmployeeDocument } from './models';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/employees';

  list(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.base);
  }

  get(id: string): Observable<EmployeeDetailResponse> {
    return this.http.get<EmployeeDetailResponse>(`${this.base}/${id}`);
  }

  create(formData: FormData): Observable<{ employee: Employee }> {
    return this.http.post<{ employee: Employee }>(this.base, formData);
  }

  update(id: string, formData: FormData): Observable<{ employee: Employee }> {
    return this.http.put<{ employee: Employee }>(`${this.base}/${id}`, formData);
  }

  remove(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/${id}`);
  }

  addDocument(employeeId: string, type: DocType, file: File): Observable<EmployeeDocument> {
    const fd = new FormData();
    fd.append('type', type);
    fd.append('file', file);
    return this.http.post<EmployeeDocument>(`${this.base}/${employeeId}/documents`, fd);
  }

  deleteDocument(employeeId: string, docId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/${employeeId}/documents/${docId}`);
  }
}
