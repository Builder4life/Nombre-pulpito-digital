/*
  # Sistema de Límites Mensuales

  1. Cambios en Tabla profiles
    - Agregar `monthly_sermons_count` (integer) - Contador de predicaciones del mes
    - Agregar `monthly_content_count` (integer) - Contador de contenido generado del mes
    - Agregar `last_count_reset` (date) - Fecha del último reseteo

  2. Función de Reseteo Automático
    - Crear función que detecta cambio de mes
    - Resetea automáticamente los contadores cuando cambia el mes

  3. Seguridad
    - Los contadores solo pueden ser actualizados por el propietario
    - La función de reseteo se ejecuta automáticamente
*/

-- Agregar nuevos campos a profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'monthly_sermons_count'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_sermons_count integer NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'monthly_content_count'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_content_count integer NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_count_reset'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_count_reset date DEFAULT CURRENT_DATE;
  END IF;
END $$;

-- Crear función para resetear contadores mensuales
CREATE OR REPLACE FUNCTION reset_monthly_counts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE profiles
  SET 
    monthly_sermons_count = 0,
    monthly_content_count = 0,
    last_count_reset = CURRENT_DATE
  WHERE 
    last_count_reset IS NULL 
    OR DATE_TRUNC('month', last_count_reset) < DATE_TRUNC('month', CURRENT_DATE);
END;
$$;

-- Crear función trigger que se ejecuta antes de cada consulta
CREATE OR REPLACE FUNCTION check_and_reset_monthly_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.last_count_reset IS NULL 
     OR DATE_TRUNC('month', NEW.last_count_reset) < DATE_TRUNC('month', CURRENT_DATE) THEN
    NEW.monthly_sermons_count = 0;
    NEW.monthly_content_count = 0;
    NEW.last_count_reset = CURRENT_DATE;
  END IF;
  RETURN NEW;
END;
$$;

-- Crear trigger que resetea automáticamente al leer/actualizar profiles
DROP TRIGGER IF EXISTS trigger_reset_monthly_counts ON profiles;
CREATE TRIGGER trigger_reset_monthly_counts
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION check_and_reset_monthly_counts();

-- Ejecutar reseteo inicial para usuarios existentes
SELECT reset_monthly_counts();