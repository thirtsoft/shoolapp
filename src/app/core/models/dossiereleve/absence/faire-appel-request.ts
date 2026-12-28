import { AttendanceRecordRequest } from "./attendance-record-request";

export interface FaireAppelRequest {
  courseId?: number;
  classeId?: number;
  presences: AttendanceRecordRequest[];
}