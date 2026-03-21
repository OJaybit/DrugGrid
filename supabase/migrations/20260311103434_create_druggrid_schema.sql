/*
  # DrugGrid - Hospital Drug Shift Accountability System
  
  ## Overview
  Multi-tenant hospital drug inventory and shift accountability system.
  Each hospital operates independently using a unique hospital_code.
  
  ## Tables Created
  
  ### 1. hospitals
  Stores hospital registration information
  - `id` (uuid, primary key) - Unique hospital identifier
  - `hospital_name` (text) - Full hospital name
  - `hospital_code` (text, unique) - Unique code for hospital login (e.g., SMH001)
  - `created_at` (timestamptz) - Registration timestamp
  
  ### 2. users
  Stores user accounts (nurses and matrons) linked to hospitals
  - `id` (uuid, primary key) - Links to auth.users
  - `hospital_id` (uuid) - Foreign key to hospitals
  - `name` (text) - User's full name
  - `email` (text) - User's email address
  - `role` (text) - User role: 'nurse' or 'matron'
  - `created_at` (timestamptz) - Account creation timestamp
  
  ### 3. drugs
  Master drug inventory list per hospital
  - `id` (uuid, primary key) - Unique drug identifier
  - `hospital_id` (uuid) - Foreign key to hospitals
  - `drug_name` (text) - Name of the drug
  - `category` (text) - Category: 'tablet', 'injection', 'syrup'
  - `unit_type` (text) - Unit type: 'tablet', 'ampoule', 'bottle'
  - `current_balance` (integer) - Current stock balance
  - `low_stock_threshold` (integer) - Alert threshold (default: 10)
  - `created_at` (timestamptz) - Drug addition timestamp
  
  ### 4. shift_records
  Records for each shift submission
  - `id` (uuid, primary key) - Unique shift record identifier
  - `hospital_id` (uuid) - Foreign key to hospitals
  - `shift_type` (text) - Type: 'morning', 'afternoon', 'night'
  - `nurse_id` (uuid) - Foreign key to users
  - `date` (date) - Date of the shift
  - `notes` (text) - Handover notes for next shift
  - `status` (text) - Status: 'balanced' or 'discrepancy'
  - `created_at` (timestamptz) - Shift submission timestamp
  
  ### 5. drug_entries
  Individual drug records within each shift
  - `id` (uuid, primary key) - Unique entry identifier
  - `shift_id` (uuid) - Foreign key to shift_records
  - `drug_id` (uuid) - Foreign key to drugs
  - `previous_balance` (integer) - Balance from previous shift
  - `quantity_met` (integer) - Quantity found at shift start
  - `quantity_used` (integer) - Quantity used during shift
  - `quantity_added` (integer) - Quantity added during shift
  - `expected_balance` (integer) - Calculated: previous + added - used
  - `actual_balance` (integer) - Actual balance at shift end
  - `deficiency` (integer) - Difference: actual - expected
  - `created_at` (timestamptz) - Entry creation timestamp
  
  ### 6. audit_logs
  System audit trail for all actions
  - `id` (uuid, primary key) - Unique log identifier
  - `hospital_id` (uuid) - Foreign key to hospitals
  - `user_id` (uuid) - Foreign key to users
  - `action` (text) - Description of action performed
  - `affected_record` (text) - Reference to affected record
  - `timestamp` (timestamptz) - Action timestamp
  
  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Policies ensure hospitals can only access their own data
  - Users can only access data from their associated hospital
  - Matrons have read access to all hospital data
  - Nurses have limited access to shift records and drug entries
  
  ## Important Notes
  1. All tables include hospital_id for multi-tenant isolation
  2. Foreign key constraints maintain data integrity
  3. Indexes added for performance on frequently queried columns
  4. Default values set for appropriate columns
  5. Cascading deletes configured where appropriate
*/

-- Create hospitals table
CREATE TABLE IF NOT EXISTS hospitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_name text NOT NULL,
  hospital_code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create users table (extends auth.users)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('nurse', 'matron')),
  created_at timestamptz DEFAULT now()
);

-- Create drugs table
CREATE TABLE IF NOT EXISTS drugs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  drug_name text NOT NULL,
  category text NOT NULL CHECK (category IN ('tablet', 'injection', 'syrup')),
  unit_type text NOT NULL CHECK (unit_type IN ('tablet', 'ampoule', 'bottle')),
  current_balance integer DEFAULT 0,
  low_stock_threshold integer DEFAULT 10,
  created_at timestamptz DEFAULT now()
);

-- Create shift_records table
CREATE TABLE IF NOT EXISTS shift_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  shift_type text NOT NULL CHECK (shift_type IN ('morning', 'afternoon', 'night')),
  nurse_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date date NOT NULL,
  notes text DEFAULT '',
  status text DEFAULT 'balanced' CHECK (status IN ('balanced', 'discrepancy')),
  created_at timestamptz DEFAULT now()
);

-- Create drug_entries table
CREATE TABLE IF NOT EXISTS drug_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id uuid NOT NULL REFERENCES shift_records(id) ON DELETE CASCADE,
  drug_id uuid NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  previous_balance integer DEFAULT 0,
  quantity_met integer DEFAULT 0,
  quantity_used integer DEFAULT 0,
  quantity_added integer DEFAULT 0,
  expected_balance integer DEFAULT 0,
  actual_balance integer DEFAULT 0,
  deficiency integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action text NOT NULL,
  affected_record text,
  timestamp timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_hospital_id ON users(hospital_id);
CREATE INDEX IF NOT EXISTS idx_drugs_hospital_id ON drugs(hospital_id);
CREATE INDEX IF NOT EXISTS idx_shift_records_hospital_id ON shift_records(hospital_id);
CREATE INDEX IF NOT EXISTS idx_shift_records_date ON shift_records(date);
CREATE INDEX IF NOT EXISTS idx_drug_entries_shift_id ON drug_entries(shift_id);
CREATE INDEX IF NOT EXISTS idx_drug_entries_drug_id ON drug_entries(drug_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_hospital_id ON audit_logs(hospital_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Enable Row Level Security
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE drug_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for hospitals table
CREATE POLICY "Users can view their own hospital"
  ON hospitals FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policies for users table
CREATE POLICY "Users can view users in their hospital"
  ON users FOR SELECT
  TO authenticated
  USING (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- RLS Policies for drugs table
CREATE POLICY "Users can view drugs in their hospital"
  ON drugs FOR SELECT
  TO authenticated
  USING (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can add drugs in their hospital"
  ON drugs FOR INSERT
  TO authenticated
  WITH CHECK (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update drugs in their hospital"
  ON drugs FOR UPDATE
  TO authenticated
  USING (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policies for shift_records table
CREATE POLICY "Users can view shift records in their hospital"
  ON shift_records FOR SELECT
  TO authenticated
  USING (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Nurses can create shift records in their hospital"
  ON shift_records FOR INSERT
  TO authenticated
  WITH CHECK (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
    AND nurse_id = auth.uid()
  );

CREATE POLICY "Nurses can update their own shift records"
  ON shift_records FOR UPDATE
  TO authenticated
  USING (nurse_id = auth.uid())
  WITH CHECK (nurse_id = auth.uid());

-- RLS Policies for drug_entries table
CREATE POLICY "Users can view drug entries in their hospital"
  ON drug_entries FOR SELECT
  TO authenticated
  USING (
    shift_id IN (
      SELECT id FROM shift_records
      WHERE hospital_id IN (
        SELECT hospital_id FROM users WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create drug entries for shifts in their hospital"
  ON drug_entries FOR INSERT
  TO authenticated
  WITH CHECK (
    shift_id IN (
      SELECT id FROM shift_records
      WHERE hospital_id IN (
        SELECT hospital_id FROM users WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update drug entries for shifts in their hospital"
  ON drug_entries FOR UPDATE
  TO authenticated
  USING (
    shift_id IN (
      SELECT id FROM shift_records
      WHERE hospital_id IN (
        SELECT hospital_id FROM users WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    shift_id IN (
      SELECT id FROM shift_records
      WHERE hospital_id IN (
        SELECT hospital_id FROM users WHERE id = auth.uid()
      )
    )
  );

-- RLS Policies for audit_logs table
CREATE POLICY "Users can view audit logs in their hospital"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create audit logs for their hospital"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    hospital_id IN (
      SELECT hospital_id FROM users WHERE id = auth.uid()
    )
    AND user_id = auth.uid()
  );