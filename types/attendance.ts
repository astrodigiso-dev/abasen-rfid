// Attendance system type definitions

export interface Student {
  id: string
  name: string
  class: string
  rfid_tag: string
  nis?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AttendanceLog {
  id: string
  student_id: string
  date: string
  check_in?: string
  check_out?: string
  status: 'present' | 'checked_in' | 'absent' | 'unknown' | 'late' | 'early_leave' | 'permission'
  notes?: string
  created_at: string
  updated_at: string
  student?: Student
}

export interface AttendanceSummary {
  id: string
  student_id: string
  month: number
  year: number
  total_days: number
  present_days: number
  absent_days: number
  late_days: number
  early_leave_days: number
  permission_days: number
  created_at: string
  updated_at: string
  student?: Student
}

export interface AttendanceStats {
  total_records: number
  present_days: number
  absent_days: number
  late_days: number
  early_leave_days: number
  attendance_rate: number
}

export interface AttendanceFilters {
  startDate?: string
  endDate?: string
  class?: string
  studentId?: string
  status?: string
}

export interface AttendanceReportResponse {
  data: (AttendanceLog & { student: Student })[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  summary: {
    totalStudents: number
    presentToday: number
    absentToday: number
    averageAttendanceRate: number
  }
}

export interface CreateAttendanceRequest {
  student_id: string
  check_in?: Date
  check_out?: Date
  date?: string
  notes?: string
}

export interface UpdateAttendanceRequest {
  check_in?: Date
  check_out?: Date
  notes?: string
}

export interface StudentWithStats extends Student {
  stats?: AttendanceStats
}

export interface DailyAttendanceRecord {
  student: Student
  checkIn?: string
  checkOut?: string
  status: string
  notes?: string
}

export interface MonthlyAttendanceData {
  month: number
  year: number
  students: StudentWithStats[]
  summary: {
    totalStudents: number
    averageAttendance: number
    mostAbsent: Student[]
    bestAttendance: Student[]
  }
}

export interface SemesterAttendanceData {
  semesterStart: string
  semesterEnd: string
  monthlyData: MonthlyAttendanceData[]
  overallStats: {
    totalSchoolDays: number
    averageAttendanceRate: number
    topPerformers: Student[]
    needsAttention: Student[]
  }
}