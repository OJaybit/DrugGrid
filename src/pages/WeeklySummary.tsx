import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface DrugSummary {
  drug_name: string
  total_used: number
  total_added: number
  net_change: number
}

export default function WeeklySummary() {
  const { hospital } = useAuthStore()
  const [summary, setSummary] = useState<DrugSummary[]>([])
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
    if (hospital && startDate && endDate) loadSummary()
  }, [hospital, startDate, endDate])

  const loadSummary = async () => {
    if (!hospital) return

    setLoading(true)
    try {
      const { data: shifts } = await supabase
        .from('shift_records')
        .select('id')
        .eq('hospital_id', hospital.id)
        .gte('date', startDate)
        .lte('date', endDate)

      if (!shifts || shifts.length === 0) {
        setSummary([])
        setLoading(false)
        return
      }

      const shiftIds = shifts.map((s) => s.id)

      const { data: entries } = await supabase
        .from('drug_entries')
        .select(`
          quantity_used,
          quantity_added,
          drug:drugs(drug_name)
        `)
        .in('shift_id', shiftIds)

      const drugMap = new Map<string, DrugSummary>()

      entries?.forEach((entry: any) => {
        const drugName = entry.drug?.drug_name || 'Unknown'
        const existing = drugMap.get(drugName) || {
          drug_name: drugName,
          total_used: 0,
          total_added: 0,
          net_change: 0,
        }

        existing.total_used += entry.quantity_used
        existing.total_added += entry.quantity_added
        existing.net_change = existing.total_added - existing.total_used

        drugMap.set(drugName, existing)
      })

      setSummary(Array.from(drugMap.values()).sort((a, b) =>
        a.drug_name.localeCompare(b.drug_name)
      ))
    } catch (error) {
      console.error('Error loading summary:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Select Date Range</CardTitle>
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
          <CardTitle>Drug Usage Summary</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : summary.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No data available for selected date range
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b-2 border-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold">Drug Name</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Total Used</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Total Added</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Net Change</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map((item) => (
                    <tr key={item.drug_name} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{item.drug_name}</td>
                      <td className="px-4 py-3 text-center text-red-600 font-semibold">
                        {item.total_used}
                      </td>
                      <td className="px-4 py-3 text-center text-green-600 font-semibold">
                        {item.total_added}
                      </td>
                      <td className="px-4 py-3 text-center font-bold">
                        <span
                          className={
                            item.net_change > 0
                              ? 'text-green-600'
                              : item.net_change < 0
                              ? 'text-red-600'
                              : 'text-gray-600'
                          }
                        >
                          {item.net_change > 0 ? '+' : ''}
                          {item.net_change}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
