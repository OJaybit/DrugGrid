import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { formatDate } from '@/lib/utils'

interface Drug {
  id: string
  drug_name: string
}

interface HistoryEntry {
  shift: {
    date: string
    shift_type: string
    nurse: {
      name: string
    }
  }
  quantity_used: number
  quantity_added: number
  previous_balance: number
  actual_balance: number
}

export default function DrugHistory() {
  const { hospital } = useAuthStore()
  const [drugs, setDrugs] = useState<Drug[]>([])
  const [selectedDrug, setSelectedDrug] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (hospital) loadDrugs()
  }, [hospital])

  useEffect(() => {
    if (selectedDrug) loadHistory()
  }, [selectedDrug])

  const loadDrugs = async () => {
    if (!hospital) return

    const { data } = await supabase
      .from('drugs')
      .select('id, drug_name')
      .eq('hospital_id', hospital.id)
      .order('drug_name')

    if (data && data.length > 0) {
      setDrugs(data)
      setSelectedDrug(data[0].id)
    }
    setLoading(false)
  }

  const loadHistory = async () => {
    if (!selectedDrug) return

    try {
      const { data } = await supabase
        .from('drug_entries')
        .select(`
          quantity_used,
          quantity_added,
          previous_balance,
          actual_balance,
          shift:shift_records(
            date,
            shift_type,
            nurse:users(name)
          )
        `)
        .eq('drug_id', selectedDrug)
        .order('created_at', { ascending: false })
        .limit(50)

      setHistory((data as any) || [])
    } catch (error) {
      console.error('Error loading history:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading drugs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Select Drug</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="drug">Drug</Label>
            <Select
              id="drug"
              value={selectedDrug}
              onChange={(e) => setSelectedDrug(e.target.value)}
            >
              {drugs.map((drug) => (
                <option key={drug.id} value={drug.id}>
                  {drug.drug_name}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            History: {drugs.find((d) => d.id === selectedDrug)?.drug_name}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No history found for this drug
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b-2 border-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Shift</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Nurse</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Previous</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Used</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Added</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Final</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((entry, idx) => (
                    <tr key={idx} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">
                        {formatDate(entry.shift.date)}
                      </td>
                      <td className="px-4 py-3 text-sm capitalize">
                        {entry.shift.shift_type}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {entry.shift.nurse?.name || 'Unknown'}
                      </td>
                      <td className="px-4 py-3 text-center font-medium">
                        {entry.previous_balance}
                      </td>
                      <td className="px-4 py-3 text-center text-red-600 font-semibold">
                        {entry.quantity_used}
                      </td>
                      <td className="px-4 py-3 text-center text-green-600 font-semibold">
                        {entry.quantity_added}
                      </td>
                      <td className="px-4 py-3 text-center font-bold">
                        {entry.actual_balance}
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
