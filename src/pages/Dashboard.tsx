import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Activity, AlertTriangle, Package, FileText, Plus } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Drug {
  id: string
  drug_name: string
  current_balance: number
  low_stock_threshold: number
  category: string
}

interface ShiftRecord {
  id: string
  date: string
  shift_type: string
  status: string
  nurse: {
    name: string
  }
}

export default function Dashboard() {
  const { hospital, user } = useAuthStore()
  const [stats, setStats] = useState({
    totalDrugs: 0,
    lowStockDrugs: 0,
    todayShifts: 0,
    discrepancies: 0,
  })
  const [lowStockDrugs, setLowStockDrugs] = useState<Drug[]>([])
  const [recentShifts, setRecentShifts] = useState<ShiftRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!hospital) return
    loadDashboardData()
  }, [hospital])

  const loadDashboardData = async () => {
    if (!hospital) return

    try {
      const { data: drugs } = await supabase
        .from('drugs')
        .select('*')
        .eq('hospital_id', hospital.id)

      const lowStock = drugs?.filter(
        (drug) => drug.current_balance < drug.low_stock_threshold
      ) || []

      const today = new Date().toISOString().split('T')[0]
      const { data: shifts } = await supabase
        .from('shift_records')
        .select(`
          *,
          nurse:users!shift_records_nurse_id_fkey(name)
        `)
        .eq('hospital_id', hospital.id)
        .eq('date', today)

      const { data: allShifts } = await supabase
        .from('shift_records')
        .select(`
          *,
          nurse:users!shift_records_nurse_id_fkey(name)
        `)
        .eq('hospital_id', hospital.id)
        .order('created_at', { ascending: false })
        .limit(5)

      const discrepancyCount = shifts?.filter((s) => s.status === 'discrepancy').length || 0

      setStats({
        totalDrugs: drugs?.length || 0,
        lowStockDrugs: lowStock.length,
        todayShifts: shifts?.length || 0,
        discrepancies: discrepancyCount,
      })
      setLowStockDrugs(lowStock)
      setRecentShifts(allShifts || [])
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.name}
        </h1>
        <p className="text-muted-foreground mt-1">
          Here's what's happening with your drug inventory today
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Drugs</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDrugs}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active drug inventory
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.lowStockDrugs}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Drugs below threshold
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Shifts</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayShifts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Shifts recorded today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Discrepancies</CardTitle>
            <Activity className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.discrepancies}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Found today
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Low Stock Drugs</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockDrugs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No low stock alerts
              </p>
            ) : (
              <div className="space-y-3">
                {lowStockDrugs.map((drug) => (
                  <div
                    key={drug.id}
                    className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-200 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-sm">{drug.drug_name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {drug.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-yellow-700">
                        {drug.current_balance} left
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Threshold: {drug.low_stock_threshold}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Shifts</CardTitle>
          </CardHeader>
          <CardContent>
            {recentShifts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No shifts recorded yet
              </p>
            ) : (
              <div className="space-y-3">
                {recentShifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-sm capitalize">
                        {shift.shift_type} Shift
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {shift.nurse?.name || 'Unknown'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {formatDate(shift.date)}
                      </p>
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                          shift.status === 'balanced'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {shift.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button className="h-20" variant="outline">
              <div className="text-center">
                <FileText className="h-6 w-6 mx-auto mb-2" />
                <p className="text-sm font-medium">Record Shift</p>
              </div>
            </Button>
            <Button className="h-20" variant="outline">
              <div className="text-center">
                <Plus className="h-6 w-6 mx-auto mb-2" />
                <p className="text-sm font-medium">Add Drug</p>
              </div>
            </Button>
            <Button className="h-20" variant="outline">
              <div className="text-center">
                <Activity className="h-6 w-6 mx-auto mb-2" />
                <p className="text-sm font-medium">View Reports</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
