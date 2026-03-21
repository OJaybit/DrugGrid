import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Trash2 } from 'lucide-react'

interface Drug {
  id: string
  drug_name: string
  category: string
  unit_type: string
  current_balance: number
  low_stock_threshold: number
}

export default function AddDrug() {
  const { hospital, createAuditLog } = useAuthStore()
  const [drugName, setDrugName] = useState('')
  const [category, setCategory] = useState<'tablet' | 'injection' | 'syrup'>('tablet')
  const [unitType, setUnitType] = useState<'tablet' | 'ampoule' | 'bottle'>('tablet')
  const [initialQuantity, setInitialQuantity] = useState(0)
  const [lowStockThreshold, setLowStockThreshold] = useState(10)
  const [drugs, setDrugs] = useState<Drug[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (hospital) loadDrugs()
  }, [hospital])

  const loadDrugs = async () => {
    if (!hospital) return

    const { data } = await supabase
      .from('drugs')
      .select('*')
      .eq('hospital_id', hospital.id)
      .order('drug_name')

    if (data) setDrugs(data)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hospital) return

    setLoading(true)
    try {
      const { error } = await supabase.from('drugs').insert({
        hospital_id: hospital.id,
        drug_name: drugName,
        category,
        unit_type: unitType,
        current_balance: initialQuantity,
        low_stock_threshold: lowStockThreshold,
      })

      if (error) throw error

      await createAuditLog(`Added new drug: ${drugName}`)

      setDrugName('')
      setInitialQuantity(0)
      setLowStockThreshold(10)
      loadDrugs()
      alert('Drug added successfully!')
    } catch (error) {
      console.error('Error adding drug:', error)
      alert('Failed to add drug')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return

    try {
      const { error } = await supabase.from('drugs').delete().eq('id', id)

      if (error) throw error

      await createAuditLog(`Deleted drug: ${name}`)
      loadDrugs()
      alert('Drug deleted successfully!')
    } catch (error) {
      console.error('Error deleting drug:', error)
      alert('Failed to delete drug')
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Drug</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="drugName">Drug Name</Label>
                <Input
                  id="drugName"
                  placeholder="e.g., Paracetamol"
                  value={drugName}
                  onChange={(e) => setDrugName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  required
                >
                  <option value="tablet">Tablet</option>
                  <option value="injection">Injection</option>
                  <option value="syrup">Syrup</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="unitType">Unit Type</Label>
                <Select
                  id="unitType"
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value as any)}
                  required
                >
                  <option value="tablet">Tablet</option>
                  <option value="ampoule">Ampoule</option>
                  <option value="bottle">Bottle</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="initialQuantity">Initial Quantity</Label>
                <Input
                  id="initialQuantity"
                  type="number"
                  min="0"
                  value={initialQuantity}
                  onChange={(e) => setInitialQuantity(parseInt(e.target.value) || 0)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                <Input
                  id="lowStockThreshold"
                  type="number"
                  min="0"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(parseInt(e.target.value) || 10)}
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={loading}>
              <Plus className="h-4 w-4 mr-2" />
              {loading ? 'Adding...' : 'Add Drug'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Drug Inventory ({drugs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-4 py-3 text-left text-sm font-semibold">Drug Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Unit Type</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Balance</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Threshold</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {drugs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No drugs added yet. Add your first drug above.
                    </td>
                  </tr>
                ) : (
                  drugs.map((drug) => (
                    <tr key={drug.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{drug.drug_name}</td>
                      <td className="px-4 py-3 capitalize">{drug.category}</td>
                      <td className="px-4 py-3 capitalize">{drug.unit_type}</td>
                      <td className="px-4 py-3 text-center font-semibold">
                        {drug.current_balance}
                      </td>
                      <td className="px-4 py-3 text-center">{drug.low_stock_threshold}</td>
                      <td className="px-4 py-3 text-center">
                        {drug.current_balance < drug.low_stock_threshold ? (
                          <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                            Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                            In Stock
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(drug.id, drug.drug_name)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
