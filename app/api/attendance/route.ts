import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// Define interfaces for better type safety
interface AttendanceRequest {
  rfid_tag: string
}

interface AttendanceResponse {
  success: boolean
  message: string
  student?: {
    id: string
    name: string
    class: string
  }
  attendance?: {
    id: string
    check_in?: string
    check_out?: string
    status: string
  }
  timestamp: string
}

// Constants
const SCHOOL_START_TIME = { hour: 7, minute: 0 } // 7:00 AM
const SCHOOL_END_TIME = { hour: 15, minute: 30 } // 3:30 PM

export async function POST(request: NextRequest) {
  try {
    // Check for authentication
    const authHeader = request.headers.get('Authorization')
    const expectedSecret = process.env.RFID_API_SECRET_KEY

    if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.split(' ')[1] !== expectedSecret) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse request body
    const body: AttendanceRequest = await request.json()

    if (!body.rfid_tag || typeof body.rfid_tag !== 'string') {
      return NextResponse.json(
        { success: false, message: 'RFID tag is required and must be a string' },
        { status: 400 }
      )
    }

    const { rfid_tag } = body
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const currentTime = now.toTimeString()

    // Find student by RFID tag
    const { data: student, error: studentError } = await supabaseAdmin
      .from('students')
      .select('id, name, class, is_active')
      .eq('rfid_tag', rfid_tag)
      .eq('is_active', true)
      .single()

    if (studentError || !student) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid RFID tag or student not found',
          timestamp: now.toISOString()
        } as AttendanceResponse,
        { status: 404 }
      )
    }

    // Check for existing attendance log for today
    const { data: existingLog, error: logError } = await supabaseAdmin
      .from('attendance_logs')
      .select('*')
      .eq('student_id', student.id)
      .eq('date', today.toISOString().split('T')[0])
      .single()

    if (logError && logError.code !== 'PGRST116') { // PGRST116 means no rows returned
      return NextResponse.json(
        {
          success: false,
          message: 'Database error when checking attendance',
          timestamp: now.toISOString()
        } as AttendanceResponse,
        { status: 500 }
      )
    }

    let attendanceRecord
    let responseMessage: string

    if (!existingLog) {
      // First scan of the day - check in
      const { data: newLog, error: insertError } = await supabaseAdmin
        .from('attendance_logs')
        .insert({
          student_id: student.id,
          date: today.toISOString().split('T')[0],
          check_in: now.toISOString(),
          notes: getCheckInNote(now)
        })
        .select()
        .single()

      if (insertError) {
        console.error('Error creating attendance log:', insertError)
        return NextResponse.json(
          {
            success: false,
            message: 'Failed to record check-in',
            timestamp: now.toISOString()
          } as AttendanceResponse,
          { status: 500 }
        )
      }

      attendanceRecord = {
        id: newLog.id,
        check_in: newLog.check_in,
        status: 'checked_in'
      }
      responseMessage = `Check-in successful. Welcome, ${student.name}!`

    } else if (existingLog.check_in && !existingLog.check_out) {
      // Second scan - check out
      const { data: updatedLog, error: updateError } = await supabaseAdmin
        .from('attendance_logs')
        .update({
          check_out: now.toISOString(),
          notes: getCheckOutNote(now, existingLog.check_in)
        })
        .eq('id', existingLog.id)
        .select()
        .single()

      if (updateError) {
        console.error('Error updating attendance log:', updateError)
        return NextResponse.json(
          {
            success: false,
            message: 'Failed to record check-out',
            timestamp: now.toISOString()
          } as AttendanceResponse,
          { status: 500 }
        )
      }

      attendanceRecord = {
        id: updatedLog.id,
        check_in: updatedLog.check_in,
        check_out: updatedLog.check_out,
        status: updatedLog.status
      }
      responseMessage = `Check-out successful. Goodbye, ${student.name}!`

    } else {
      // Edge case: student already checked in and out
      return NextResponse.json(
        {
          success: false,
          message: 'Attendance already recorded for today',
          student: {
            id: student.id,
            name: student.name,
            class: student.class
          },
          attendance: {
            id: existingLog.id,
            check_in: existingLog.check_in,
            check_out: existingLog.check_out,
            status: existingLog.status
          },
          timestamp: now.toISOString()
        } as AttendanceResponse,
        { status: 400 }
      )
    }

    // Return success response
    const response: AttendanceResponse = {
      success: true,
      message: responseMessage,
      student: {
        id: student.id,
        name: student.name,
        class: student.class
      },
      attendance: attendanceRecord,
      timestamp: now.toISOString()
    }

    return NextResponse.json(response, { status: 200 })

  } catch (error) {
    console.error('Attendance API error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      } as AttendanceResponse,
      { status: 500 }
    )
  }
}

// Helper functions
function getCheckInNote(checkInTime: Date): string {
  const hour = checkInTime.getHours()
  const minute = checkInTime.getMinutes()

  if (hour < SCHOOL_START_TIME.hour || (hour === SCHOOL_START_TIME.hour && minute <= SCHOOL_START_TIME.minute)) {
    return 'On time'
  } else if (hour <= SCHOOL_START_TIME.hour + 1) {
    return 'Late (within 1 hour)'
  } else {
    return 'Very late'
  }
}

function getCheckOutNote(checkOutTime: Date, checkInTime: string): string {
  const checkOutHour = checkOutTime.getHours()
  const checkInDate = new Date(checkInTime)

  // Calculate duration
  const duration = checkOutTime.getTime() - checkInDate.getTime()
  const hours = Math.floor(duration / (1000 * 60 * 60))

  if (checkOutHour < SCHOOL_END_TIME.hour ||
      (checkOutHour === SCHOOL_END_TIME.hour && checkOutTime.getMinutes() < SCHOOL_END_TIME.minute)) {
    return `Early departure (${hours}h attendance)`
  } else {
    return `Full day attendance (${hours}h)`
  }
}

// GET method for testing/debugging
export async function GET() {
  return NextResponse.json(
    {
      message: 'RFID Attendance API is running',
      version: '1.0.0',
      endpoints: {
        POST: '/api/attendance - Process RFID scan',
        GET: '/api/attendance - API status'
      }
    },
    { status: 200 }
  )
}