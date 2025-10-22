import { supabase, supabaseAdmin } from '@/lib/supabase'
import type {
  Student,
  AttendanceLog,
  AttendanceSummary,
  AttendanceStats,
  AttendanceFilters,
  AttendanceReportResponse,
  CreateAttendanceRequest,
  UpdateAttendanceRequest,
  StudentWithStats,
  DailyAttendanceRecord,
  MonthlyAttendanceData,
  SemesterAttendanceData
} from '@/types/attendance'

// Student management functions
export async function getStudentByRfidTag(rfid_tag: string): Promise<Student | null> {
  try {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('rfid_tag', rfid_tag)
      .eq('is_active', true)
      .single()

    if (error) {
      console.error('Error fetching student by RFID tag:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Unexpected error fetching student:', error)
    return null
  }
}

export async function getStudentById(student_id: string): Promise<Student | null> {
  try {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', student_id)
      .eq('is_active', true)
      .single()

    if (error) {
      console.error('Error fetching student by ID:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Unexpected error fetching student:', error)
    return null
  }
}

export async function getAllStudents(activeOnly: boolean = true): Promise<Student[]> {
  try {
    let query = supabase
      .from('students')
      .select('*')
      .order('class', { ascending: true })
      .order('name', { ascending: true })

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching all students:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Unexpected error fetching students:', error)
    return []
  }
}

export async function getStudentsByClass(className: string): Promise<Student[]> {
  try {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('class', className)
      .eq('is_active', true)
      .order('name', { ascending: true })

    if (error) {
      console.error('Error fetching students by class:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Unexpected error fetching students by class:', error)
    return []
  }
}

// Attendance log functions
export async function getTodayAttendanceLog(student_id: string): Promise<AttendanceLog | null> {
  try {
    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('attendance_logs')
      .select('*')
      .eq('student_id', student_id)
      .eq('date', today)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No record found
        return null
      }
      console.error('Error fetching today\'s attendance:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Unexpected error fetching today\'s attendance:', error)
    return null
  }
}

export async function createAttendanceLog(request: CreateAttendanceRequest): Promise<AttendanceLog | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('attendance_logs')
      .insert({
        student_id: request.student_id,
        date: request.date || new Date().toISOString().split('T')[0],
        check_in: request.check_in?.toISOString(),
        check_out: request.check_out?.toISOString(),
        notes: request.notes
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating attendance log:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Unexpected error creating attendance log:', error)
    return null
  }
}

export async function updateAttendanceLog(log_id: string, request: UpdateAttendanceRequest): Promise<AttendanceLog | null> {
  try {
    const updateData: any = {}

    if (request.check_in !== undefined) {
      updateData.check_in = request.check_in.toISOString()
    }
    if (request.check_out !== undefined) {
      updateData.check_out = request.check_out.toISOString()
    }
    if (request.notes !== undefined) {
      updateData.notes = request.notes
    }

    const { data, error } = await supabaseAdmin
      .from('attendance_logs')
      .update(updateData)
      .eq('id', log_id)
      .select()
      .single()

    if (error) {
      console.error('Error updating attendance log:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Unexpected error updating attendance log:', error)
    return null
  }
}

export async function updateAttendanceLogCheckOut(log_id: string, check_out: Date): Promise<AttendanceLog | null> {
  return updateAttendanceLog(log_id, { check_out })
}

// Reporting and analytics functions
export async function getAttendanceReports(
  filters: AttendanceFilters,
  page: number = 1,
  limit: number = 50
): Promise<AttendanceReportResponse> {
  try {
    // Build query
    let query = supabase
      .from('attendance_logs')
      .select(`
        *,
        student:students(
          id,
          name,
          class,
          rfid_tag,
          nis
        )
      `, { count: 'exact' })

    // Apply filters
    if (filters.startDate) {
      query = query.gte('date', filters.startDate)
    }
    if (filters.endDate) {
      query = query.lte('date', filters.endDate)
    }
    if (filters.studentId) {
      query = query.eq('student_id', filters.studentId)
    }
    if (filters.status) {
      query = query.eq('status', filters.status)
    }

    // Apply class filter (through student relationship)
    if (filters.class) {
      query = query.eq('student.class', filters.class)
    }

    // Order and pagination
    const from = (page - 1) * limit
    query = query
      .order('date', { ascending: false })
      .order('check_in', { ascending: false })
      .range(from, from + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error('Error fetching attendance reports:', error)
      return {
        data: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
        summary: { totalStudents: 0, presentToday: 0, absentToday: 0, averageAttendanceRate: 0 }
      }
    }

    // Calculate summary statistics
    const today = new Date().toISOString().split('T')[0]
    const todayLogs = data?.filter(log => log.date === today) || []
    const uniqueStudentsToday = new Set(todayLogs.map(log => log.student_id))

    return {
      data: data as any[],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      },
      summary: {
        totalStudents: uniqueStudentsToday.size,
        presentToday: todayLogs.filter(log => log.status === 'present' || log.status === 'checked_in').length,
        absentToday: todayLogs.filter(log => log.status === 'absent').length,
        averageAttendanceRate: 0 // Will be calculated separately if needed
      }
    }
  } catch (error) {
    console.error('Unexpected error fetching attendance reports:', error)
    return {
      data: [],
      pagination: { page, limit, total: 0, totalPages: 0 },
      summary: { totalStudents: 0, presentToday: 0, absentToday: 0, averageAttendanceRate: 0 }
    }
  }
}

export async function getDailyAttendance(date: string): Promise<DailyAttendanceRecord[]> {
  try {
    const { data, error } = await supabase
      .from('attendance_logs')
      .select(`
        *,
        student:students(
          id,
          name,
          class,
          rfid_tag,
          nis
        )
      `)
      .eq('date', date)
      .order('check_in', { ascending: true })

    if (error) {
      console.error('Error fetching daily attendance:', error)
      return []
    }

    return (data || []).map(log => ({
      student: log.student,
      checkIn: log.check_in,
      checkOut: log.check_out,
      status: log.status,
      notes: log.notes
    }))
  } catch (error) {
    console.error('Unexpected error fetching daily attendance:', error)
    return []
  }
}

export async function getMonthlyAttendance(month: number, year: number): Promise<MonthlyAttendanceData> {
  try {
    // Get all attendance logs for the month
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`
    const endDate = `${year}-${month.toString().padStart(2, '0')}-31`

    const { data, error } = await supabase
      .from('attendance_logs')
      .select(`
        *,
        student:students(
          id,
          name,
          class,
          rfid_tag,
          nis
        )
      `)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (error) {
      console.error('Error fetching monthly attendance:', error)
      return {
        month,
        year,
        students: [],
        summary: {
          totalStudents: 0,
          averageAttendance: 0,
          mostAbsent: [],
          bestAttendance: []
        }
      }
    }

    // Group by student and calculate stats
    const studentMap = new Map<string, StudentWithStats>()

    data?.forEach(log => {
      if (!log.student) return

      if (!studentMap.has(log.student.id)) {
        studentMap.set(log.student.id, {
          ...log.student,
          stats: {
            total_records: 0,
            present_days: 0,
            absent_days: 0,
            late_days: 0,
            early_leave_days: 0,
            attendance_rate: 0
          }
        })
      }

      const student = studentMap.get(log.student.id)!
      student.stats!.total_records++

      switch (log.status) {
        case 'present':
        case 'checked_in':
          student.stats!.present_days++
          break
        case 'absent':
          student.stats!.absent_days++
          break
        case 'late':
          student.stats!.late_days++
          break
        case 'early_leave':
          student.stats!.early_leave_days++
          break
      }
    })

    // Calculate attendance rates
    const students = Array.from(studentMap.values()).map(student => ({
      ...student,
      stats: {
        ...student.stats!,
        attendance_rate: student.stats!.total_records > 0
          ? Math.round((student.stats!.present_days / student.stats!.total_records) * 100)
          : 0
      }
    }))

    // Calculate summary
    const totalStudents = students.length
    const averageAttendance = students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + s.stats!.attendance_rate, 0) / students.length)
      : 0

    const sortedByAttendance = [...students].sort((a, b) => a.stats!.attendance_rate - b.stats!.attendance_rate)
    const mostAbsent = sortedByAttendance.slice(0, Math.min(5, sortedByAttendance.length))
    const bestAttendance = sortedByAttendance.slice(-Math.min(5, sortedByAttendance.length)).reverse()

    return {
      month,
      year,
      students,
      summary: {
        totalStudents,
        averageAttendance,
        mostAbsent,
        bestAttendance
      }
    }
  } catch (error) {
    console.error('Unexpected error fetching monthly attendance:', error)
    return {
      month,
      year,
      students: [],
      summary: {
        totalStudents: 0,
        averageAttendance: 0,
        mostAbsent: [],
        bestAttendance: []
      }
    }
  }
}

export async function getStudentAttendanceStats(
  student_id: string,
  startDate?: string,
  endDate?: string
): Promise<AttendanceStats | null> {
  try {
    const { data, error } = await supabase.rpc('get_student_attendance_stats', {
      p_student_id: student_id,
      p_start_date: startDate,
      p_end_date: endDate
    })

    if (error) {
      console.error('Error fetching student attendance stats:', error)
      return null
    }

    return data?.[0] || null
  } catch (error) {
    console.error('Unexpected error fetching student stats:', error)
    return null
  }
}

// Attendance summary functions
export async function getAttendanceSummaries(
  student_id: string,
  startMonth?: number,
  startYear?: number,
  endMonth?: number,
  endYear?: number
): Promise<AttendanceSummary[]> {
  try {
    let query = supabase
      .from('attendance_summary')
      .select(`
        *,
        student:students(
          id,
          name,
          class,
          rfid_tag,
          nis
        )
      `)
      .eq('student_id', student_id)
      .order('year', { ascending: true })
      .order('month', { ascending: true })

    if (startMonth && startYear) {
      query = query.gte('year', startYear)
      if (startMonth > 1) {
        query = query.gte('month', startMonth)
      }
    }

    if (endMonth && endYear) {
      query = query.lte('year', endYear)
      if (endMonth < 12) {
        query = query.lte('month', endMonth)
      }
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching attendance summaries:', error)
      return []
    }

    return data as any[]
  } catch (error) {
    console.error('Unexpected error fetching attendance summaries:', error)
    return []
  }
}

// Utility functions
export function getAttendanceStatus(checkIn?: string, checkOut?: string): string {
  if (!checkIn) return 'absent'
  if (!checkOut) return 'checked_in'

  const checkInTime = new Date(checkIn)
  const checkOutTime = new Date(checkOut)

  // Check if late (after 7:30 AM)
  if (checkInTime.getHours() > 7 || (checkInTime.getHours() === 7 && checkInTime.getMinutes() > 30)) {
    return 'late'
  }

  // Check if early leave (before 3:30 PM)
  if (checkOutTime.getHours() < 15 || (checkOutTime.getHours() === 15 && checkOutTime.getMinutes() < 30)) {
    return 'early_leave'
  }

  return 'present'
}

export function formatDuration(checkIn: string, checkOut: string): string {
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  const duration = end.getTime() - start.getTime()

  const hours = Math.floor(duration / (1000 * 60 * 60))
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60))

  return `${hours}h ${minutes}m`
}