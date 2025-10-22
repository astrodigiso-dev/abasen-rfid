'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CalendarDaysIcon, MagnifyingGlassIcon, UserGroupIcon } from '@heroicons/react/24/outline'

// Placeholder data - would be fetched from API in real implementation
const todayAttendance = [
  {
    id: 1,
    student: { name: 'Ahmad Rizki', class: 'X IPA 1', nis: '2021001' },
    checkIn: '07:15',
    checkOut: '-',
    status: 'present' as const,
    notes: 'On time'
  },
  {
    id: 2,
    student: { name: 'Siti Nurhaliza', class: 'X IPA 1', nis: '2021002' },
    checkIn: '07:22',
    checkOut: '-',
    status: 'present' as const,
    notes: 'On time'
  },
  {
    id: 3,
    student: { name: 'Budi Santoso', class: 'X IPA 2', nis: '2021003' },
    checkIn: '07:45',
    checkOut: '-',
    status: 'late' as const,
    notes: 'Late (15 minutes)'
  },
  {
    id: 4,
    student: { name: 'Dewi Lestari', class: 'X IPS 1', nis: '2021004' },
    checkIn: '-',
    checkOut: '-',
    status: 'absent' as const,
    notes: 'Not checked in'
  },
  {
    id: 5,
    student: { name: 'Eko Prasetyo', class: 'X IPS 1', nis: '2021005' },
    checkIn: '07:10',
    checkOut: '15:35',
    status: 'present' as const,
    notes: 'Completed'
  },
]

const monthlySummary = [
  { month: 'Januari', present: 20, absent: 2, rate: 90.9 },
  { month: 'Februari', present: 18, absent: 2, rate: 90.0 },
  { month: 'Maret', present: 22, absent: 1, rate: 95.7 },
]

export default function AttendanceDashboard() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')

  const filteredAttendance = todayAttendance.filter(record => {
    const matchesSearch = record.student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         record.student.nis.includes(searchTerm)
    const matchesClass = selectedClass === 'all' || record.student.class === selectedClass
    return matchesSearch && matchesClass
  })

  const stats = {
    total: todayAttendance.length,
    present: todayAttendance.filter(r => r.status === 'present').length,
    late: todayAttendance.filter(r => r.status === 'late').length,
    absent: todayAttendance.filter(r => r.status === 'absent').length,
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge variant="default" className="bg-green-100 text-green-800">Hadir</Badge>
      case 'late':
        return <Badge variant="default" className="bg-yellow-100 text-yellow-800">Terlambat</Badge>
      case 'absent':
        return <Badge variant="default" className="bg-red-100 text-red-800">Tidak Hadir</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const uniqueClasses = Array.from(new Set(todayAttendance.map(r => r.student.class)))

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Manajemen Absensi</h1>
        <p className="text-gray-600">Pantau dan kelola data kehadiran siswa</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Siswa</CardTitle>
            <UserGroupIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Hari ini</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hadir</CardTitle>
            <div className="w-4 h-4 bg-green-500 rounded-full" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.present}</div>
            <p className="text-xs text-muted-foreground">
              {((stats.present / stats.total) * 100).toFixed(1)}% dari total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Terlambat</CardTitle>
            <div className="w-4 h-4 bg-yellow-500 rounded-full" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.late}</div>
            <p className="text-xs text-muted-foreground">
              {((stats.late / stats.total) * 100).toFixed(1)}% dari total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tidak Hadir</CardTitle>
            <div className="w-4 h-4 bg-red-500 rounded-full" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
            <p className="text-xs text-muted-foreground">
              {((stats.absent / stats.total) * 100).toFixed(1)}% dari total
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="daily" className="space-y-6">
        <TabsList>
          <TabsTrigger value="daily">Absensi Harian</TabsTrigger>
          <TabsTrigger value="monthly">Rekap Bulanan</TabsTrigger>
          <TabsTrigger value="semester">Rekap Semester</TabsTrigger>
        </TabsList>

        <TabsContent value="daily" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
                <div>
                  <CardTitle>Absensi Hari Ini</CardTitle>
                  <CardDescription>
                    {new Date().toLocaleDateString('id-ID', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                      placeholder="Cari nama atau NIS..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">Semua Kelas</option>
                    {uniqueClasses.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Siswa</TableHead>
                    <TableHead>Kelas</TableHead>
                    <TableHead>NIS</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Keterangan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendance.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{record.student.name}</TableCell>
                      <TableCell>{record.student.class}</TableCell>
                      <TableCell>{record.student.nis}</TableCell>
                      <TableCell>{record.checkIn}</TableCell>
                      <TableCell>{record.checkOut}</TableCell>
                      <TableCell>{getStatusBadge(record.status)}</TableCell>
                      <TableCell className="text-sm text-gray-600">{record.notes}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Rekapitulasi Bulanan</CardTitle>
              <CardDescription>Statistik kehadiran per bulan</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bulan</TableHead>
                    <TableHead>Hadir</TableHead>
                    <TableHead>Tidak Hadir</TableHead>
                    <TableHead>Tingkat Kehadiran</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthlySummary.map((month) => (
                    <TableRow key={month.month}>
                      <TableCell className="font-medium">{month.month}</TableCell>
                      <TableCell>{month.present} hari</TableCell>
                      <TableCell>{month.absent} hari</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-green-500 h-2 rounded-full"
                              style={{ width: `${month.rate}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{month.rate}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="semester" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Rekapitulasi Semester</CardTitle>
              <CardDescription>Data kehadiran semester ini</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Data semester akan tersedia</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Fitur rekapitulasi semester akan segera tersedia.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}