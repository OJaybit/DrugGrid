# DrugGrid - Hospital Drug Shift Accountability System

A modern web application designed to help hospitals accurately track drugs and injections across nurse shifts.

## Features

### Multi-Tenant Architecture
- Each hospital operates independently using a unique Hospital Code
- Secure data isolation using Supabase Row Level Security
- Support for multiple hospitals on a single platform

### User Roles
- **Nurse**: Record shift drug inventory, view drug lists, submit shift reports
- **Matron**: Full access including reports, audit logs, and discrepancy monitoring

### Core Functionality

#### Shift Drug Recording
- Three daily shifts: Morning, Afternoon, Night
- Automatic carryover from previous shift
- Real-time calculation of expected vs actual balances
- Visual discrepancy indicators (green for balanced, red for discrepancies)
- Handover notes between shifts

#### Drug Management
- Add/remove drugs from hospital inventory
- Categorize by type (tablet, injection, syrup)
- Set unit types (tablet, ampoule, bottle)
- Configure low stock thresholds
- Automatic low stock alerts

#### Reporting & Analytics
- Shift reports with date range filtering
- Weekly drug usage summaries
- Drug history tracking
- Audit logs for all system actions
- Discrepancy detection and alerts

### Security
- Email/password authentication with hospital code verification
- Row Level Security (RLS) policies
- Comprehensive audit logging
- Hospital data isolation

## Technology Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS
- **UI Components**: Custom components based on shadcn/ui patterns
- **Database**: PostgreSQL via Supabase
- **Authentication**: Supabase Auth
- **State Management**: Zustand
- **Routing**: Client-side navigation

## Getting Started

1. Register a new hospital account
2. Create user accounts for nurses and matrons
3. Add drugs to the inventory
4. Start recording shifts

## Key Pages

- **Dashboard**: Overview of drug inventory, low stock alerts, and recent shifts
- **Shift Records**: Core shift recording interface with automatic calculations
- **Add Drug**: Manage hospital drug inventory
- **Drug History**: View historical data for specific drugs
- **Reports**: View shift reports with discrepancy filtering
- **Weekly Summary**: Analyze drug usage over time
- **Audit Logs**: Complete audit trail (Matron only)
- **Settings**: View hospital and user information

## Database Schema

- `hospitals`: Hospital registration data
- `users`: User accounts linked to hospitals
- `drugs`: Drug inventory per hospital
- `shift_records`: Shift submission records
- `drug_entries`: Individual drug entries per shift
- `audit_logs`: System audit trail

## Development

```bash
npm install
npm run dev
npm run build
```

## Version

1.0.0
