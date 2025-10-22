'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  UserGroupIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  TrendingUpIcon
} from '@heroicons/react/24/outline'

interface AttendanceStats {
  totalStudents: number
  presentToday: number
  absentToday: number
  lateToday: number
  earlyLeaveToday: number
  attendanceRate: number
  previousDayRate?: number
}

interface AttendanceStatsCardsProps {
  stats: AttendanceStats
  isLoading?: boolean
}

export default function AttendanceStatsCards({ stats, isLoading }: AttendanceStatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-gray-200 rounded animate-pulse w-20" />
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded animate-pulse mb-2" />
              <div className="h-3 bg-gray-200 rounded animate-pulse w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const rateChange = stats.previousDayRate
    ? stats.attendanceRate - stats.previousDayRate
    : 0

  const rateChangeIcon = rateChange > 0
    ? <TrendingUpIcon className="h-4 w-4 text-green-500" />
    : rateChange < 0
    ? <TrendingUpIcon className="h-4 w-4 text-red-500 rotate-180" />
    : null

  const rateChangeColor = rateChange > 0 ? 'text-green-600' : rateChange < 0 ? 'text-red-600' : 'text-gray-600'

  const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    iconColor = 'text-gray-500',
    valueColor = 'text-gray-900'
  }: {
    title: string
    value: string | number
    subtitle?: string
    icon: React.ReactNode
    iconColor?: string
    valueColor?: string
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className={iconColor}>{icon}</div>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${valueColor}`}>{value}</div>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </CardContent>
    </Card>
  )

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard
        title="Total Siswa"
        value={stats.totalStudents}
        subtitle="Siswa terdaftar aktif"
        icon={<UserGroupIcon className="h-4 w-4" />}
      />

      <StatCard
        title="Hadir Hari Ini"
        value={stats.presentToday}
        subtitle={
          stats.totalStudents > 0
            ? `${((stats.presentToday / stats.totalStudents) * 100).toFixed(1)}% dari total`
            : 'Tidak ada data'
        }
        icon={<CheckCircleIcon className="h-4 w-4" />}
        iconColor="text-green-600"
        valueColor="text-green-600"
      />

      <StatCard
        title="Tidak Hadir"
        value={stats.absentToday}
        subtitle={
          stats.totalStudents > 0
            ? `${((stats.absentToday / stats.totalStudents) * 100).toFixed(1)}% dari total`
            : 'Tidak ada data'
        }
        icon={<XCircleIcon className="h-4 w-4" />}
        iconColor="text-red-600"
        valueColor="text-red-600"
      />

      <StatCard
        title="Tingkat Kehadiran"
        value={`${stats.attendanceRate.toFixed(1)}%`}
        subtitle={
          rateChange !== 0 ? (
            <div className="flex items-center space-x-1">
              {rateChangeIcon}
              <span className={rateChangeColor}>
                {rateChange > 0 ? '+' : ''}{rateChange.toFixed(1)}% dari kemarin
              </span>
            </div>
          ) : 'Hari ini'
        }
        icon={<ClockIcon className="h-4 w-4" />}
        iconColor={rateChange > 0 ? 'text-green-600' : rateChange < 0 ? 'text-red-600' : 'text-gray-500'}
        valueColor={stats.attendanceRate >= 90 ? 'text-green-600' : stats.attendanceRate >= 75 ? 'text-yellow-600' : 'text-red-600'}
      />
    </div>
  )
}

// Additional detailed stats component
export function AttendanceDetailedStats({ stats, isLoading }: AttendanceStatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded animate-pulse w-24" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="flex items-center justify-between">
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-16" />
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-8" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const attendanceBreakdown = [
    {
      label: 'Hadir Tepat Waktu',
      count: stats.presentToday - stats.lateToday,
      percentage: stats.totalStudents > 0
        ? ((stats.presentToday - stats.lateToday) / stats.totalStudents) * 100
        : 0,
      color: 'bg-green-500'
    },
    {
      label: 'Terlambat',
      count: stats.lateToday,
      percentage: stats.totalStudents > 0
        ? (stats.lateToday / stats.totalStudents) * 100
        : 0,
      color: 'bg-yellow-500'
    },
    {
      label: 'Tidak Hadir',
      count: stats.absentToday,
      percentage: stats.totalStudents > 0
        ? (stats.absentToday / stats.totalStudents) * 100
        : 0,
      color: 'bg-red-500'
    },
    {
      label: 'Pulang Awal',
      count: stats.earlyLeaveToday,
      percentage: stats.totalStudents > 0
        ? (stats.earlyLeaveToday / stats.totalStudents) * 100
        : 0,
      color: 'bg-orange-500'
    }
  ]

  const attendanceQuality = stats.attendanceRate >= 95 ? 'Excellent' :
                           stats.attendanceRate >= 90 ? 'Good' :
                           stats.attendanceRate >= 80 ? 'Fair' :
                           stats.attendanceRate >= 70 ? 'Poor' : 'Very Poor'

  const qualityColor = stats.attendanceRate >= 95 ? 'text-green-600' :
                      stats.attendanceRate >= 90 ? 'text-blue-600' :
                      stats.attendanceRate >= 80 ? 'text-yellow-600' :
                      stats.attendanceRate >= 70 ? 'text-orange-600' : 'text-red-600'

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Attendance Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <UserGroupIcon className="h-5 w-5" />
            <span>Distribusi Kehadiran</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {attendanceBreakdown.map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>{item.label}</span>
                  <span className="font-medium">{item.count} ({item.percentage.toFixed(1)}%)</span>
                </div>
                <Progress value={item.percentage} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Attendance Quality */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUpIcon className="h-5 w-5" />
            <span>Kualitas Kehadiran</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-center">
              <div className={`text-3xl font-bold ${qualityColor}`}>
                {stats.attendanceRate.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600">{attendanceQuality}</div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Target Harian</span>
                <span className="font-medium">95%</span>
              </div>
              <Progress value={95} className="h-2" />
              <div className="flex items-center justify-between text-sm">
                <span>Aktual</span>
                <span className="font-medium">{stats.attendanceRate.toFixed(1)}%</span>
              </div>
              <Progress value={stats.attendanceRate} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <ExclamationTriangleIcon className="h-5 w-5" />
            <span>Perhatian</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.absentToday > 0 && (
              <div className="flex items-center space-x-2 p-2 bg-red-50 rounded">
                <XCircleIcon className="h-4 w-4 text-red-600" />
                <span className="text-sm text-red-800">
                  {stats.absentToday} siswa tidak hadir hari ini
                </span>
              </div>
            )}
            {stats.lateToday > stats.totalStudents * 0.1 && (
              <div className="flex items-center space-x-2 p-2 bg-yellow-50 rounded">
                <ClockIcon className="h-4 w-4 text-yellow-600" />
                <span className="text-sm text-yellow-800">
                  Tingkat keterlambatan tinggi ({stats.lateToday} siswa)
                </span>
              </div>
            )}
            {stats.attendanceRate < 80 && (
              <div className="flex items-center space-x-2 p-2 bg-orange-50 rounded">
                <ExclamationTriangleIcon className="h-4 w-4 text-orange-600" />
                <span className="text-sm text-orange-800">
                  Tingkat kehadiran rendah, perlu perhatian
                </span>
              </div>
            )}
            {stats.attendanceRate >= 95 && stats.absentToday === 0 && (
              <div className="flex items-center space-x-2 p-2 bg-green-50 rounded">
                <CheckCircleIcon className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-800">
                  Kehadiran sempurna hari ini!
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}