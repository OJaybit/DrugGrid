import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import Layout from '@/components/Layout'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import RegisterHospital from '@/pages/RegisterHospital'
import Dashboard from '@/pages/Dashboard'
import ShiftRecords from '@/pages/ShiftRecords'
import AddDrug from '@/pages/AddDrug'
import DrugHistory from '@/pages/DrugHistory'
import Reports from '@/pages/Reports'
import WeeklySummary from '@/pages/WeeklySummary'
import AuditLogs from '@/pages/AuditLogs'
import Settings from '@/pages/Settings'

type Page =
  | 'login'
  | 'register'
  | 'register-hospital'
  | 'dashboard'
  | 'shift-records'
  | 'add-drug'
  | 'drug-history'
  | 'reports'
  | 'weekly-summary'
  | 'audit-logs'
  | 'settings'

function App() {
  const { user, isLoading, checkSession } = useAuthStore()
  const [currentPage, setCurrentPage] = useState<Page>('login')

  useEffect(() => {
    checkSession()
  }, [checkSession])

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname
      if (path === '/register') setCurrentPage('register')
      else if (path === '/register-hospital') setCurrentPage('register-hospital')
      else if (!user) setCurrentPage('login')
      else setCurrentPage('dashboard')
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [user])

  useEffect(() => {
    const path = window.location.pathname
    if (path === '/register') {
      setCurrentPage('register')
    } else if (path === '/register-hospital') {
      setCurrentPage('register-hospital')
    } else if (user) {
      if (currentPage === 'login' || currentPage === 'register' || currentPage === 'register-hospital') {
        setCurrentPage('dashboard')
      }
    } else {
      setCurrentPage('login')
    }
  }, [user])

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page)
    if (page === 'login') {
      window.history.pushState({}, '', '/')
    } else if (page === 'register') {
      window.history.pushState({}, '', '/register')
    } else if (page === 'register-hospital') {
      window.history.pushState({}, '', '/register-hospital')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto"></div>
          <p className="mt-4 text-lg text-muted-foreground">Loading DrugGrid...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    if (currentPage === 'register') {
      return <Register />
    }
    if (currentPage === 'register-hospital') {
      return <RegisterHospital />
    }
    return <Login />
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />
      case 'shift-records':
        return <ShiftRecords />
      case 'add-drug':
        return <AddDrug />
      case 'drug-history':
        return <DrugHistory />
      case 'reports':
        return <Reports />
      case 'weekly-summary':
        return <WeeklySummary />
      case 'audit-logs':
        return <AuditLogs />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate}>
      {renderPage()}
    </Layout>
  )
}

export default App
