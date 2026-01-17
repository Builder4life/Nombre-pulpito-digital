/*
  # Sistema de Bienestar Pastoral

  1. Nueva Tabla
    - `wellness_reminders`: Sistema de recordatorios de bienestar
      - `id` (uuid, PK) - Identificador único
      - `user_id` (uuid, FK) - Usuario propietario
      - `last_diagnostic_date` (timestamptz, nullable) - Última fecha de diagnóstico
      - `last_marriage_eval_date` (timestamptz, nullable) - Última fecha de evaluación matrimonial
      - `reminder_enabled` (boolean) - Si los recordatorios están habilitados
      - `created_at` (timestamptz) - Fecha de creación

  2. Seguridad
    - RLS habilitado
    - Políticas restrictivas por usuario

  3. Índices
    - Índice en user_id para consultas rápidas
*/

-- Crear tabla de recordatorios de bienestar
CREATE TABLE IF NOT EXISTS wellness_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  last_diagnostic_date timestamptz,
  last_marriage_eval_date timestamptz,
  reminder_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- Habilitar RLS
ALTER TABLE wellness_reminders ENABLE ROW LEVEL SECURITY;

-- Políticas para wellness_reminders
CREATE POLICY "Users can view own wellness reminders"
  ON wellness_reminders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own wellness reminders"
  ON wellness_reminders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own wellness reminders"
  ON wellness_reminders FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own wellness reminders"
  ON wellness_reminders FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Crear índice
CREATE INDEX IF NOT EXISTS idx_wellness_reminders_user_id ON wellness_reminders(user_id);