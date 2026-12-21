export interface AttendanceRecordRequest {
  eleveId?: number;
  attendanceDate?: string;
  status?: 'PRESENCE' | 'ABSENCE' | 'RETARD' | 'EXCLUSION';
  justified?: boolean;
  justificationReason?: string;
  arrivalTime?: string;
  lateMinutes?: number;

}