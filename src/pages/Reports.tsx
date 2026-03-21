import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDate } from '@/lib/utils'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

interface ShiftReport {
  id: string
  date: string
  shift_type: string
  status: string
  nurse: {
    name: string
  }
  drug_entries: Array<{
    drug: {
      drug_name: string
    }
    deficiency: number
  }>
}

export default function Reports() {
  const { hospital } = useAuthStore()
  const [reports, setReports] = useState<ShiftReport[]>([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const today = new Date()
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

    setEndDate(today.toISOString().split('T')[0])
    setStartDate(weekAgo.toISOString().split('T')[0])
  }, [])

  useEffect(() => {
    if (hospital && startDate && endDate) loadReports()
  }, [hospital, startDate, endDate])

  const loadReports = async () => {
    if (!hospital) return

    setLoading(true)
    try {
      const { data } = await supabase
        .from('shift_records')
        .select(`
          *,
          nurse:users!shift_records_nurse_id_fkey(name),
          drug_entries(
            deficiency,
            drug:drugs(drug_name)
          )
        `)
        .eq('hospital_id', hospital.id)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })

      setReports(data || [])
    } catch (error) {
      console.error('Error loading reports:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filter Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shift Reports ({reports.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : reports.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No reports found for selected date range
            </p>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg capitalize">
                        {report.shift_type} Shift
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(report.date)} • {report.nurse?.name || 'Unknown'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {report.status === 'balanced' ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                            Balanced
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-5 w-5 text-red-600" />
                          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                            Discrepancy
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {report.status === 'discrepancy' && report.drug_entries.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-3 mt-3">
                      <p className="text-sm font-medium text-red-900 mb-2">
                        Discrepancies Found:
                      </p>
                      <ul className="space-y-1">
                        {report.drug_entries
                          .filter((entry) => entry.deficiency !== 0)
                          .map((entry, idx) => (
                            <li key={idx} className="text-sm text-red-700">
                              {entry.drug?.drug_name}:
                              <span className="font-semibold ml-1">
                                {entry.deficiency > 0 ? '+' : ''}{entry.deficiency}
                              </span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
