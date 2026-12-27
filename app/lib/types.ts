export type AttendanceStatus = "waiting" | "present" | "Absent" | "Redirected";

// DB columns are kept as-is for compatibility with students.db:
//   name   -> RFID card UID
//   city   -> student display name
//   age    -> 1 = scanned in current session, 0 = did not scan
//   status -> attendance state
export interface Student {
  id: number;
  name: string;
  age: number;
  city: string;
  status: AttendanceStatus | string;
}

export interface ScanEvent {
  uid: string;
  granted: boolean;
  studentName?: string;
  time: string;
  reason?: string;
}
