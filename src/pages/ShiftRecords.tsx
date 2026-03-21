import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, CheckCircle2, Save } from 'lucide-react'

interface Drug {
  id: string
  drug_name: string
  category: string
  unit_type: string
  current_balance: number
}

interface DrugEntry {
  drug_id: string
  drug_name: string
  previous_balance: number
  quantity_met: number
  quantity_used: number
  quantity_added: number
  expected_balance: number
  actual_balance: number
  deficiency: number
}

export default function ShiftRecords() {
  const { hospital, user, createAuditLog } = useAuthStore()
  const [shiftType, setShiftType] = useState<'morning' | 'afternoon' | 'night'>('morning')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [previousNotes, setPreviousNotes] = useState('')
  const [drugEntries, setDrugEntries] = useState<DrugEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!hospital) return
    loadDrugs()
    loadPreviousShift()
  }, [hospital, date, shiftType])

  const loadDrugs = async () => {
    if (!hospital) return

    try {
      const { data } = await supabase
        .from('drugs')
        .select('*')
        .eq('hospital_id', hospital.id)
        .order('drug_name')

      if (data) {
        initializeDrugEntries(data)
      }
    } catch (error) {
      console.error('Error loading drugs:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadPreviousShift = async () => {
    if (!hospital) return

    try {
      const shiftOrder = { morning: 1, afternoon: 2, night: 3 }
      const currentOrder = shiftOrder[shiftType]

      let previousShiftType: string
      let previousDate = date

      if (currentOrder === 1) {
        previousShiftType = 'night'
        const d = new Date(date)
        d.setDate(d.getDate() - 1)
        previousDate = d.toISOString().split('T')[0]
      } else {
        previousShiftType = currentOrder === 2 ? 'morning' : 'afternoon'
      }

      const { data: previousShift } = await supabase
        .from('shift_records')
        .select('*, drug_entries(*)')
        .eq('hospital_id', hospital.id)
        .eq('date', previousDate)
        .eq('shift_type', previousShiftType)
        .maybeSingle()

      if (previousShift) {
        setPreviousNotes(previousShift.notes || '')
        return previousShift.drug_entries
      }
    } catch (error) {
      console.error('Error loading previous shift:', error)
    }
    return []
  }

  const initializeDrugEntries = async (drugList: Drug[]) => {
    const previousEntries = await loadPreviousShift()

    const entries: DrugEntry[] = drugList.map((drug) => {
      const previousEntry = previousEntries?.find((e: any) => e.drug_id === drug.id)
      const previousBalance = previousEntry?.actual_balance ?? drug.current_balance

      return {
        drug_id: drug.id,
        drug_name: drug.drug_name,
        previous_balance: previousBalance,
        quantity_met: 0,
        quantity_used: 0,
        quantity_added: 0,
        expected_balance: previousBalance,
        actual_balance: previousBalance,
        deficiency: 0,
      }
    })

    setDrugEntries(entries)
  }

  const updateEntry = (drugId: string, field: string, value: number) => {
    setDrugEntries((entries) =>
      entries.map((entry) => {
        if (entry.drug_id !== drugId) return entry

        const updated = { ...entry, [field]: value }

        updated.expected_balance =
          updated.previous_balance + updated.quantity_added - updated.quantity_used
        updated.actual_balance = updated.quantity_met
        updated.deficiency = updated.actual_balance - updated.expected_balance

        return updated
      })
    )
  }

  const hasDiscrepancies = drugEntries.some((entry) => entry.deficiency !== 0)

  const handleSubmit = async () => {
    if (!hospital || !user) return

    setSaving(true)
    try {
      const { data: shiftRecord, error: shiftError } = await supabase
        .from('shift_records')
        .insert({
          hospital_id: hospital.id,
          shift_type: shiftType,
          nurse_id: user.id,
          date,
          notes,
          status: hasDiscrepancies ? 'discrepancy' : 'balanced',
        })
        .select()
        .single()

      if (shiftError) throw shiftError

      const entries = drugEntries.map((entry) => ({
        shift_id: shiftRecord.id,
        drug_id: entry.drug_id,
        previous_balance: entry.previous_balance,
        quantity_met: entry.quantity_met,
        quantity_used: entry.quantity_used,
        quantity_added: entry.quantity_added,
        expected_balance: entry.expected_balance,
        actual_balance: entry.actual_balance,
        deficiency: entry.deficiency,
      }))

      const { error: entriesError } = await supabase
        .from('drug_entries')
        .insert(entries)

      if (entriesError) throw entriesError

      for (const entry of drugEntries) {
        await supabase
          .from('drugs')
          .update({ current_balance: entry.actual_balance })
          .eq('id', entry.drug_id)
      }

      await createAuditLog(
        `Submitted ${shiftType} shift for ${date}`,
        shiftRecord.id
      )

      alert('Shift record saved successfully!')

      setNotes('')
      loadDrugs()
    } catch (error) {
      console.error('Error saving shift:', error)
      alert('Failed to save shift record')
    } finally {
      setSaving(false)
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
          <CardTitle>Shift Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shiftType">Shift Type</Label>
              <Select
                id="shiftType"
                value={shiftType}
                onChange={(e) => setShiftType(e.target.value as any)}
              >
                <option value="morning">Morning Shift</option>
                <option value="afternoon">Afternoon Shift</option>
                <option value="night">Night Shift</option>
              </Select>
            </div>
          </div>

          {previousNotes && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900 mb-1">
                Previous Shift Notes:
              </p>
              <p className="text-sm text-blue-700">{previousNotes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Drug Inventory</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-4 py-3 text-left text-sm font-semibold">Drug Name</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Previous</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Met</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Used</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Added</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Expected</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Actual</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {drugEntries.map((entry) => (
                  <tr
                    key={entry.drug_id}
                    className={`border-b ${
                      entry.deficiency !== 0 ? 'bg-red-50' : 'bg-green-50'
                    }`}
                  >
                    <td className="px-4 py-3 font-medium">{entry.drug_name}</td>
                    <td className="px-4 py-3 text-center">{entry.previous_balance}</td>
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min="0"
                        value={entry.quantity_met}
                        onChange={(e) =>
                          updateEntry(entry.drug_id, 'quantity_met', parseInt(e.target.value) || 0)
                        }
                        className="w-20 mx-auto text-center"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min="0"
                        value={entry.quantity_used}
                        onChange={(e) =>
                          updateEntry(entry.drug_id, 'quantity_used', parseInt(e.target.value) || 0)
                        }
                        className="w-20 mx-auto text-center"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min="0"
                        value={entry.quantity_added}
                        onChange={(e) =>
                          updateEntry(entry.drug_id, 'quantity_added', parseInt(e.target.value) || 0)
                        }
                        className="w-20 mx-auto text-center"
                      />
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {entry.expected_balance}
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {entry.actual_balance}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {entry.deficiency === 0 ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          <AlertCircle className="h-5 w-5 text-red-600" />
                          <span className="text-sm font-bold text-red-600">
                            {entry.deficiency > 0 ? '+' : ''}
                            {entry.deficiency}
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Handover Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Enter any notes or information for the next shift..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div>
          {hasDiscrepancies && (
            <div className="flex items-center gap-2 text-yellow-600">
              <AlertCircle className="h-5 w-5" />
              <span className="font-medium">Discrepancies detected in this shift</span>
            </div>
          )}
        </div>
        <Button onClick={handleSubmit} disabled={saving} size="lg">
          <Save className="h-5 w-5 mr-2" />
          {saving ? 'Saving...' : 'Submit Shift'}
        </Button>
      </div>
    </div>
  )
}
