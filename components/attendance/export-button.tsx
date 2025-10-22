'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Calendar } from '@/components/ui/calendar'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import { format } from 'date-fns'
import { id } from 'date-fns/locale'
import type { AttendanceFilters } from '@/types/attendance'

interface ExportButtonProps {
  filters: AttendanceFilters
  data: any[]
  onExport: (format: 'csv' | 'pdf', options: ExportOptions) => void
}

interface ExportOptions {
  dateRange: {
    start: Date | undefined
    end: Date | undefined
  }
  format: 'csv' | 'pdf'
  includeFields: string[]
  groupBy?: 'none' | 'class' | 'student'
}

const availableFields = [
  { id: 'student_name', label: 'Nama Siswa' },
  { id: 'student_class', label: 'Kelas' },
  { id: 'student_nis', label: 'NIS' },
  { id: 'date', label: 'Tanggal' },
  { id: 'check_in', label: 'Check In' },
  { id: 'check_out', label: 'Check Out' },
  { id: 'duration', label: 'Durasi' },
  { id: 'status', label: 'Status' },
  { id: 'notes', label: 'Keterangan' },
]

export default function ExportButton({ filters, data, onExport }: ExportButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    dateRange: {
      start: filters.startDate ? new Date(filters.startDate) : undefined,
      end: filters.endDate ? new Date(filters.endDate) : undefined,
    },
    format: 'csv',
    includeFields: availableFields.map(f => f.id),
    groupBy: 'none'
  })

  const handleExport = (format: 'csv' | 'pdf') => {
    const options = { ...exportOptions, format }
    onExport(format, options)
    setIsDialogOpen(false)
  }

  const toggleField = (fieldId: string) => {
    setExportOptions(prev => ({
      ...prev,
      includeFields: prev.includeFields.includes(fieldId)
        ? prev.includeFields.filter(id => id !== fieldId)
        : [...prev.includeFields, fieldId]
    }))
  }

  const generatePreview = () => {
    const selectedFields = availableFields.filter(f => exportOptions.includeFields.includes(f.id))
    return selectedFields.slice(0, 3).map(f => f.label).join(', ') +
           (selectedFields.length > 3 ? ` dan ${selectedFields.length - 3} lainnya` : '')
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => handleExport('csv')}>
            Export sebagai CSV
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setIsDialogOpen(true)}>
            Export dengan Opsi Lainnya
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Export Data Absensi</DialogTitle>
            <DialogDescription>
              Pilih format dan opsi export untuk data absensi
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Export Format */}
            <div className="space-y-2">
              <Label>Format Export</Label>
              <Select
                value={exportOptions.format}
                onValueChange={(value: 'csv' | 'pdf') =>
                  setExportOptions(prev => ({ ...prev, format: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV (Excel-compatible)</SelectItem>
                  <SelectItem value="pdf">PDF Document</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tanggal Mulai</Label>
                <Calendar
                  mode="single"
                  selected={exportOptions.dateRange.start}
                  onSelect={(date) =>
                    setExportOptions(prev => ({
                      ...prev,
                      dateRange: { ...prev.dateRange, start: date }
                    }))
                  }
                  initialFocus
                />
              </div>
              <div className="space-y-2">
                <Label>Tanggal Selesai</Label>
                <Calendar
                  mode="single"
                  selected={exportOptions.dateRange.end}
                  onSelect={(date) =>
                    setExportOptions(prev => ({
                      ...prev,
                      dateRange: { ...prev.dateRange, end: date }
                    }))
                  }
                  initialFocus
                />
              </div>
            </div>

            {/* Group By */}
            <div className="space-y-2">
              <Label>Group By</Label>
              <Select
                value={exportOptions.groupBy}
                onValueChange={(value: 'none' | 'class' | 'student') =>
                  setExportOptions(prev => ({ ...prev, groupBy: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Tidak Dikelompokkan</SelectItem>
                  <SelectItem value="class">Berdasarkan Kelas</SelectItem>
                  <SelectItem value="student">Berdasarkan Siswa</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Field Selection */}
            <div className="space-y-2">
              <Label>Kolom yang Disertakan</Label>
              <div className="grid grid-cols-2 gap-2">
                {availableFields.map((field) => (
                  <label
                    key={field.id}
                    className="flex items-center space-x-2 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={exportOptions.includeFields.includes(field.id)}
                      onChange={() => toggleField(field.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{field.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Preview</h4>
              <p className="text-sm text-gray-600">
                Format: <span className="font-medium">{exportOptions.format.toUpperCase()}</span>
              </p>
              <p className="text-sm text-gray-600">
                Kolom: <span className="font-medium">{generatePreview()}</span>
              </p>
              {exportOptions.dateRange.start && exportOptions.dateRange.end && (
                <p className="text-sm text-gray-600">
                  Periode: {format(exportOptions.dateRange.start, 'dd MMM yyyy', { locale: id })} - {' '}
                  {format(exportOptions.dateRange.end, 'dd MMM yyyy', { locale: id })}
                </p>
              )}
              <p className="text-sm text-gray-600">
                Total data: <span className="font-medium">{data.length} records</span>
              </p>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Batal
              </Button>
              <Button onClick={() => handleExport(exportOptions.format)}>
                Export {exportOptions.format.toUpperCase()}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}