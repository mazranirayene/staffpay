export type AttendanceStatus = 'worked' | 'sick' | 'absent';
export type DocType = 'contract' | 'passport' | 'residence_card';
export type ReportType = 'auto' | 'manual';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface JobTranslations {
  fr: string;
  en: string;
  ro: string;
}

export interface Job {
  _id: string;
  name: string;
  translations?: JobTranslations;
  order?: number;
}

export interface Employee {
  _id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  job?: string;
  dailySalary: number;
  phone: string;
  email: string;
  photo: string;
  createdAt?: string;
  updatedAt?: string;
  todayStatus?: AttendanceStatus | null;
}

export interface EmployeeDocument {
  _id: string;
  employee: string;
  type: DocType;
  originalName: string;
  file: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface EmployeeDetailResponse {
  employee: Employee;
  documents: EmployeeDocument[];
}

export interface AttendanceEmployee {
  _id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  job?: string;
  dailySalary: number;
  photo: string;
}

export interface AttendanceItem {
  employee: AttendanceEmployee;
  status: AttendanceStatus | null;
}

export interface AttendanceDay {
  date: string;
  items: AttendanceItem[];
}

export interface ReportDay {
  date: string;
  status: AttendanceStatus | null;
}

export interface ReportEmployeeInfo {
  firstName: string;
  lastName: string;
  job?: string;
  photo?: string;
  phone?: string;
  email?: string;
  dailySalary?: number;
}

export interface Report {
  _id: string;
  employee: string;
  employeeName: string;
  job?: string;
  startDate: string;
  endDate: string;
  days: ReportDay[];
  totalDays: number;
  workedDays: number;
  sickDays: number;
  absentDays: number;
  unrecordedDays: number;
  dailySalary: number;
  totalSalary: number;
  type: ReportType;
  generatedAt: string;
  employeeInfo?: ReportEmployeeInfo | null;
}

export interface ReportPage {
  items: Report[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  filters: { from: string | null; to: string | null };
}
