import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import AttendanceDashboard from '@/components/attendance/attendance-dashboard'

export default async function AttendancePage() {
  const { userId } = await auth()

  if (!userId) {
    redirect('/sign-in')
  }

  return <AttendanceDashboard />
}