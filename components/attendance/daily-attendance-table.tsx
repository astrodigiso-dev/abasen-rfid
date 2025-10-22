'use client'

import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  ArrowDownTrayIcon,
  EyeIcon,
  PencilIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import type { AttendanceLog, Student } from '@/types/attendance'
import { format } from 'date-fns'
import { id } from 'date-fns/locale'

interface DailyAttendanceTableProps {
  data: (AttendanceLog & { student: Student })[]
  isLoading?: boolean
  onEdit?: (record: AttendanceLog) => void
  onView?: (record: AttendanceLog) => void
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  onPageChange?: (page: number) => void
}

export default function DailyAttendanceTable({
  data,
  isLoading = false,
  onEdit,
  onView,
  pagination,
  onPageChange
}: DailyAttendanceTableProps) {
  const [sortField, setSortField] = useState<keyof AttendanceLog>('date')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  const handleSort = (field: keyof AttendanceLog) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge variant="default" className="bg-green-100 text-green-800">Hadir</Badge>
      case 'late':
        return <Badge variant="default" className="bg-yellow-100 text-yellow-800">Terlambat</Badge>
      case 'absent':
        return <Badge variant="default" className="bg-red-100 text-red-800">Tidak Hadir</Badge>
      case 'checked_in':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Sudah Check In</Badge>
      case 'early_leave':
        return <Badge variant="default" className="bg-orange-100 text-orange-800">Pulang Awal</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const formatTime = (timeString?: string) => {
    if (!timeString) return '-'
    try {
      return format(new Date(timeString), 'HH:mm', { locale: id })
    } catch {
      return '-'
    }
  }

  const calculateDuration = (checkIn?: string, checkOut?: string) => {
    if (!checkIn || !checkOut) return '-'
    try {
      const start = new Date(checkIn)
      const end = new Date(checkOut)
      const duration = Math.floor((end.getTime() - start.getTime()) / (1000 * 60))
      const hours = Math.floor(duration / 60)
      const minutes = duration % 60
      return `${hours}j ${minutes}m`
    } catch {
      return '-'
    }
  }

  const handleExport = () => {
    // Create CSV content
    const headers = ['Nama', 'Kelas', 'NIS', 'Check In', 'Check Out', 'Durasi', 'Status', 'Keterangan']
    const csvContent = [
      headers.join(','),
      ...data.map(record => [
        record.student.name,
        record.student.class,
        record.student.nis || '',
        formatTime(record.check_in),
        formatTime(record.check_out),
        calculateDuration(record.check_in, record.check_out),
        record.status,
        record.notes || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n')

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `absensi_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Data Absensi</h3>
          <Button variant="outline" size="sm" disabled>
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Siswa</TableHead>
                <TableHead>Kelas</TableHead>
                <TableHead>Check In</TableHead>
                <TableHead>Check Out</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><div className="h-4 bg-gray-200 rounded animate-pulse" /></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded animate-pulse" /></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded animate-pulse" /></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded animate-pulse" /></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded animate-pulse" /></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded animate-pulse" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">
          Data Absensi ({pagination?.total || data.length} records)
        </h3>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Siswa</TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead>NIS</TableHead>
              <TableHead
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => handleSort('check_in')}
              >
                <div className="flex items-center space-x-1">
                  <span>Check In</span>
                  {sortField === 'check_in' && (
                    <span className="text-xs">
                      {sortDirection === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </TableHead>
              <TableHead
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => handleSort('check_out')}
              >
                <div className="flex items-center space-x-1">
                  <span>Check Out</span>
                  {sortField === 'check_out' && (
                    <span className="text-xs">
                      {sortDirection === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </TableHead>
              <TableHead>Durasi</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Keterangan</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  <div className="flex flex-col items-center space-y-2">
                    <MagnifyingGlassIcon className="h-8 w-8 text-gray-400" />
                    <p className="text-gray-500">Tidak ada data absensi yang ditemukan</p>
                    <p className="text-sm text-gray-400">Coba ubah filter atau pilih tanggal yang berbeda</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data.map((record) => (
                <TableRow key={record.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium">
                    <div>
                      <p className="font-medium">{record.student.name}</p>
                      <p className="text-sm text-gray-500">{record.student.rfid_tag}</p>
                    </div>
                  </TableCell>
                  <TableCell>{record.student.class}</TableCell>
                  <TableCell>{record.student.nis || '-'}</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <p className="font-mono text-sm">{formatTime(record.check_in)}</p>
                      {record.check_in && (
                        <p className="text-xs text-gray-500">
                          {format(new Date(record.check_in), 'dd MMM yyyy', { locale: id })}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <p className="font-mono text-sm">{formatTime(record.check_out)}</p>
                      {record.check_out && (
                        <p className="text-xs text-gray-500">
                          {format(new Date(record.check_out), 'dd MMM yyyy', { locale: id })}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {calculateDuration(record.check_in, record.check_out)}
                  </TableCell>
                  <TableCell>{getStatusBadge(record.status)}</TableCell>
                  <TableCell className="max-w-xs">
                    <p className="text-sm text-gray-600 truncate" title={record.notes}>
                      {record.notes || '-'}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end space-x-2">
                      {onView && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onView(record)}
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                      )}
                      {onEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(record)}
                        >
                          <PencilIcon className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Menampilkan {((pagination.page - 1) * pagination.limit) + 1} hingga{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} dari{' '}
            {pagination.total} data
          </p>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => onPageChange?.(pagination.page - 1)}
                  className={pagination.page <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {[...Array(pagination.totalPages)].map((_, i) => {
                const page = i + 1
                const isCurrentPage = page === pagination.page
                const isNearCurrent = Math.abs(page - pagination.page) <= 2 ||
                  page === 1 ||
                  page === pagination.totalPages

                if (!isNearCurrent && i > 0 && i < pagination.totalPages - 1) {
                  if (i === pagination.page - 3 || i === pagination.page + 3) {
                    return (
                      <PaginationItem key={page}>
                        <span className="px-4 py-2">...</span>
                      </PaginationItem>
                    )
                  }
                  return null
                }

                return (
                  <PaginationItem key={page}>
                    <PaginationLink
                      onClick={() => onPageChange?.(page)}
                      isActive={isCurrentPage}
                      className="cursor-pointer"
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                )
              })}
              <PaginationItem>
                <PaginationNext
                  onClick={() => onPageChange?.(pagination.page + 1)}
                  className={pagination.page >= pagination.totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}