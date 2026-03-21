import { useAuthStore } from '@/store/authStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Activity } from 'lucide-react'

export default function Settings() {
  const { user, hospital } = useAuthStore()

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Hospital Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm text-muted-foreground">Hospital Name</p>
            <p className="font-medium">{hospital?.hospital_name}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Hospital Code</p>
            <p className="font-medium font-mono">{hospital?.hospital_code}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Registration Date</p>
            <p className="font-medium">
              {hospital?.created_at
                ? new Date(hospital.created_at).toLocaleDateString()
                : 'N/A'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm text-muted-foreground">Full Name</p>
            <p className="font-medium">{user?.name}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Email</p>
            <p className="font-medium">{user?.email}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Role</p>
            <p className="font-medium capitalize">{user?.role}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About DrugGrid</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
              <Activity className="h-8 w-8 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2">
                Hospital Drug Shift Accountability System
              </h3>
              <p className="text-sm text-muted-foreground mb-2">
                DrugGrid helps hospitals accurately track drugs and injections across nurse
                shifts. The system ensures that every shift records the drugs they met, drugs
                used, drugs added, and the final balance.
              </p>
              <p className="text-sm text-muted-foreground">
                Version 1.0.0
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
