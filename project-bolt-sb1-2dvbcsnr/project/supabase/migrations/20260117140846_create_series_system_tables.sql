/*
  # Sistema de Series de Predicaciones - Tablas y Datos

  1. Nuevas Tablas
    - `categories`: Catálogo de categorías de series con subtemas
      - `id` (uuid, PK) - Identificador único
      - `name` (text) - Nombre de la categoría
      - `icon` (text) - Emoji/icono de la categoría
      - `description` (text) - Introducción pastoral (2-3 párrafos)
      - `subtopics` (jsonb) - Array de subtemas de la categoría
      - `is_free` (boolean) - Si es accesible en plan gratuito
      - `order_number` (integer) - Orden de visualización
      - `created_at` (timestamptz) - Fecha de creación
    
    - `sermon_series`: Series creadas por usuarios
      - `id` (uuid, PK) - Identificador único
      - `user_id` (uuid, FK) - Usuario propietario
      - `title` (text) - Título de la serie
      - `category` (text, nullable) - Categoría origen
      - `subtopic` (text, nullable) - Subtema seleccionado
      - `sermon_count` (integer) - Cantidad de predicaciones
      - `created_at` (timestamptz) - Fecha de creación
    
    - `sermon_series_items`: Predicaciones individuales de cada serie
      - `id` (uuid, PK) - Identificador único
      - `series_id` (uuid, FK) - Serie a la que pertenece
      - `order_number` (integer) - Orden en la serie
      - `title` (text) - Título de la predicación
      - `bible_text` (text) - Texto bíblico principal
      - `content` (jsonb) - Estructura completa del bosquejo
      - `created_at` (timestamptz) - Fecha de creación
    
    - `preaching_year_plan`: Plan anual de predicación por períodos
      - `id` (uuid, PK) - Identificador único
      - `user_id` (uuid, FK) - Usuario propietario
      - `period` (text) - Período ('jan-feb', 'mar-apr', etc.)
      - `focus` (text) - Enfoque temático del período
      - `series_id` (uuid, FK nullable) - Serie asociada
      - `status` (text) - Estado ('sin_planificar', 'planificado')
      - `updated_at` (timestamptz) - Última actualización

  2. Seguridad
    - RLS habilitado en todas las tablas
    - Políticas restrictivas por usuario
    - Tabla `categories` es de solo lectura para usuarios

  3. Índices
    - Índices en claves foráneas para optimización
    - Índice en user_id para consultas rápidas

  4. Datos Iniciales
    - Inserción de 14 categorías predefinidas
    - 3 categorías gratuitas, 11 premium
*/

-- Crear tabla de categorías
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  subtopics jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_free boolean NOT NULL DEFAULT false,
  order_number integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Crear tabla de series
CREATE TABLE IF NOT EXISTS sermon_series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  category text DEFAULT '',
  subtopic text DEFAULT '',
  sermon_count integer NOT NULL DEFAULT 4,
  created_at timestamptz DEFAULT now()
);

-- Crear tabla de items de series
CREATE TABLE IF NOT EXISTS sermon_series_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id uuid NOT NULL REFERENCES sermon_series(id) ON DELETE CASCADE,
  order_number integer NOT NULL DEFAULT 1,
  title text NOT NULL DEFAULT '',
  bible_text text NOT NULL DEFAULT '',
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Crear tabla de plan anual
CREATE TABLE IF NOT EXISTS preaching_year_plan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  period text NOT NULL,
  focus text NOT NULL DEFAULT '',
  series_id uuid REFERENCES sermon_series(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'sin_planificar',
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, period)
);

-- Habilitar RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE sermon_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE sermon_series_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE preaching_year_plan ENABLE ROW LEVEL SECURITY;

-- Políticas para categories (solo lectura para todos)
CREATE POLICY "Categories are viewable by everyone"
  ON categories FOR SELECT
  TO authenticated
  USING (true);

-- Políticas para sermon_series
CREATE POLICY "Users can view own sermon series"
  ON sermon_series FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sermon series"
  ON sermon_series FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sermon series"
  ON sermon_series FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sermon series"
  ON sermon_series FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Políticas para sermon_series_items
CREATE POLICY "Users can view own sermon series items"
  ON sermon_series_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sermon_series
      WHERE sermon_series.id = sermon_series_items.series_id
      AND sermon_series.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own sermon series items"
  ON sermon_series_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sermon_series
      WHERE sermon_series.id = sermon_series_items.series_id
      AND sermon_series.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own sermon series items"
  ON sermon_series_items FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sermon_series
      WHERE sermon_series.id = sermon_series_items.series_id
      AND sermon_series.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sermon_series
      WHERE sermon_series.id = sermon_series_items.series_id
      AND sermon_series.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own sermon series items"
  ON sermon_series_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sermon_series
      WHERE sermon_series.id = sermon_series_items.series_id
      AND sermon_series.user_id = auth.uid()
    )
  );

-- Políticas para preaching_year_plan
CREATE POLICY "Users can view own year plan"
  ON preaching_year_plan FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own year plan"
  ON preaching_year_plan FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own year plan"
  ON preaching_year_plan FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own year plan"
  ON preaching_year_plan FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Crear índices para optimización
CREATE INDEX IF NOT EXISTS idx_sermon_series_user_id ON sermon_series(user_id);
CREATE INDEX IF NOT EXISTS idx_sermon_series_items_series_id ON sermon_series_items(series_id);
CREATE INDEX IF NOT EXISTS idx_preaching_year_plan_user_id ON preaching_year_plan(user_id);

-- Insertar categorías predefinidas
INSERT INTO categories (name, icon, description, subtopics, is_free, order_number)
VALUES
  (
    'Fundamentos de Fe',
    '🙏',
    'Las bases doctrinales del cristianismo son esenciales para el crecimiento de toda congregación. Esta serie te ayudará a fortalecer la comprensión de verdades fundamentales como la gracia, la identidad en Cristo y la seguridad de salvación.\n\nPredicar sobre estos temas permite que tu congregación desarrolle raíces profundas en la fe, preparándolos para enfrentar desafíos espirituales con confianza. Son temas que nunca pasan de moda y que siempre necesitan ser reforzados.\n\nEstas predicaciones son especialmente útiles para nuevos creyentes, pero también refrescan y profundizan el entendimiento de los cristianos maduros.',
    '["La Gracia", "Identidad en Cristo", "El Nuevo Pacto", "Seguridad de Salvación"]'::jsonb,
    true,
    1
  ),
  (
    'Justicia Social y Reino',
    '⚖️',
    'El llamado bíblico a la justicia social no es opcional sino central al mensaje del Reino de Dios. Como pastores, debemos equipar a nuestra congregación para ser agentes de cambio en sus comunidades, defendiendo a los vulnerables y practicando la misericordia.\n\nEstas predicaciones ayudan a tu iglesia a entender que la fe genuina siempre resulta en acción compasiva. El evangelio transforma no solo corazones individuales, sino también estructuras sociales injustas.\n\nEs crucial abordar estos temas con sensibilidad pastoral, conectando la teología bíblica con las realidades contemporáneas que tu congregación enfrenta.',
    '["El pobre y vulnerable", "El extranjero/inmigrante", "Defensa de los sin voz"]'::jsonb,
    false,
    2
  ),
  (
    'Ética del Trabajo y Economía',
    '💼',
    'En un mundo donde el trabajo consume gran parte de nuestras vidas, es vital que los creyentes comprendan una teología bíblica del trabajo. Nuestro trabajo no es una maldición, sino una expresión de adoración y servicio a Dios.\n\nEstas predicaciones equipan a tu congregación para ver su empleo como ministerio, manejar las finanzas con sabiduría y practicar integridad en ambientes laborales desafiantes. Son temas profundamente prácticos que tocan la vida diaria de cada miembro.\n\nPredicar sobre economía y trabajo desde una perspectiva bíblica ayuda a tu iglesia a ser sal y luz en el mercado laboral, transformando culturas corporativas con valores del Reino.',
    '["Trabajo como adoración", "Mayordomía/dinero", "Ética empresarial"]'::jsonb,
    false,
    3
  ),
  (
    'Dignidad Humana',
    '👤',
    'Cada ser humano lleva la imagen de Dios, lo que otorga dignidad inherente a toda persona sin excepción. Como iglesia, debemos ser la voz más clara defendiendo el valor de cada vida, especialmente en una cultura que constantemente lo cuestiona.\n\nEstas series equipan a tu congregación para abordar temas controversiales con gracia y verdad, manteniendo convicciones bíblicas firmes mientras muestran el amor de Cristo. Son conversaciones difíciles pero necesarias.\n\nTu liderazgo pastoral en estos temas establecerá el tono para cómo tu iglesia interactúa con las tensiones culturales contemporáneas, siendo faros de esperanza y reconciliación.',
    '["Racismo y reconciliación", "Santidad de la vida", "Lengua y redes sociales"]'::jsonb,
    false,
    4
  ),
  (
    'Iglesia y Estado',
    '🏛️',
    'La relación entre fe y ciudadanía ha sido compleja a lo largo de la historia. Los creyentes necesitan claridad bíblica sobre cómo honrar autoridades mientras mantienen lealtad suprema a Cristo.\n\nEstas predicaciones ayudan a tu congregación a navegar tensiones políticas con sabiduría, participar activamente en sus comunidades y saber cuándo la obediencia a Dios requiere desobediencia civil. Son temas especialmente relevantes en tiempos electorales.\n\nTu liderazgo en este área puede unificar a tu iglesia alrededor de principios bíblicos en lugar de dividirla por preferencias políticas partidistas.',
    '["Cristiano como ciudadano", "Orar por la ciudad", "Cuándo obedecer/resistir"]'::jsonb,
    false,
    5
  ),
  (
    'Cuidado de la Creación',
    '🌍',
    'Dios nos ha encomendado el cuidado de Su creación desde Génesis. La mayordomía ambiental no es una agenda política sino un mandato bíblico que los cristianos deben tomar en serio.\n\nEstas predicaciones ayudan a tu congregación a desarrollar una ecología bíblica, entendiendo cómo nuestras decisiones diarias impactan el mundo que Dios creó. Es un tema que conecta especialmente con generaciones jóvenes.\n\nAbordar el cuidado de la creación desde una perspectiva bíblica posiciona a tu iglesia como responsable y consciente, reflejando el corazón de Dios por toda Su obra.',
    '["Mayordomía del planeta", "Ecología bíblica"]'::jsonb,
    false,
    6
  ),
  (
    'Salud Mental y Sufrimiento',
    '🧠',
    'La salud mental es uno de los desafíos más significativos de nuestra generación. La iglesia debe ser un refugio seguro donde las personas puedan ser honestas sobre sus luchas sin temor al juicio.\n\nEstas series te equipan para abordar ansiedad, depresión y dolor con sensibilidad pastoral y verdad bíblica. No son soluciones simplistas, sino acompañamiento compasivo fundamentado en las Escrituras.\n\nPredicar sobre estos temas comunica que tu iglesia es un lugar de sanidad y esperanza, donde el sufrimiento no se niega sino que se lleva a la luz del evangelio.',
    '["Teología del sufrimiento", "Ansiedad/depresión y fe", "Acompañar en dolor"]'::jsonb,
    false,
    7
  ),
  (
    'Carácter y Virtudes',
    '💎',
    'El carácter cristiano se forja a través de la transformación del Espíritu Santo en nosotros. Estas predicaciones ayudan a tu congregación a cultivar virtudes que reflejan a Cristo en su vida diaria.\n\nIntegridad, humildad y perdón no son cualidades opcionales sino marcas distintivas del discipulado genuino. Tu iglesia necesita ser desafiada constantemente a crecer en estas áreas.\n\nPredicar sobre carácter y virtudes crea una cultura de santidad práctica en tu congregación, donde el cristianismo no es solo doctrinal sino transformadoramente vivencial.',
    '["Integridad", "Humildad vs. auto-promoción", "Perdón y restauración"]'::jsonb,
    false,
    8
  ),
  (
    'Evangelismo y Apologética',
    '🗣️',
    'Cada creyente es llamado a ser testigo de Cristo, pero muchos se sienten ill-equipped para compartir su fe efectivamente. Esta serie los equipa con herramientas prácticas y confianza bíblica.\n\nEn una cultura post-cristiana llena de escepticismo, los cristianos necesitan saber no solo qué creen sino por qué lo creen. La apologética prepara a tu congregación para responder dudas con gracia y verdad.\n\nEstas predicaciones transforman a tu iglesia de comunidad consumidora a movimiento misionero, cumpliendo activamente la Gran Comisión en sus contextos cotidianos.',
    '["Compartir fe hoy", "Responder dudas contemporáneas"]'::jsonb,
    false,
    9
  ),
  (
    'Familia y Relaciones',
    '👨‍👩‍👧‍👦',
    'La familia es la institución fundamental que Dios estableció, y la iglesia debe equipar a las familias para florecer según Su diseño. Estas series abordan matrimonio, crianza y relaciones con sabiduría bíblica práctica.\n\nCada etapa de vida tiene desafíos únicos, desde soltería hasta matrimonio y paternidad. Tu congregación necesita guía pastoral relevante para navegar estas temporadas con fidelidad a Cristo.\n\nPredicar sobre familia y relaciones fortalece el tejido relacional de tu iglesia, creando hogares que reflejan el amor de Cristo y modelan el evangelio para la próxima generación.',
    '["Matrimonio", "Crianza", "Soltería", "Relaciones sanas"]'::jsonb,
    true,
    10
  ),
  (
    'Crecimiento Espiritual',
    '💪',
    'El discipulado intencional es esencial para una iglesia saludable. Estas predicaciones desafían a tu congregación a no conformarse con cristianismo superficial sino a buscar madurez espiritual profunda.\n\nLas disciplinas espirituales, el descubrimiento de dones y el servicio activo son componentes clave del crecimiento. Tu liderazgo en este área moldea una congregación de discípulos comprometidos, no solo asistentes pasivos.\n\nEstas series crean una cultura de crecimiento continuo donde cada miembro es desafiado a avanzar en su caminar con Cristo y servir activamente en el Reino.',
    '["Madurez", "Disciplinas", "Dones", "Servicio"]'::jsonb,
    true,
    11
  ),
  (
    'Batallas Internas',
    '😰',
    'Las luchas internas que enfrentan los creyentes son reales y a menudo silenciosas. Como pastor, crear espacio seguro para abordar temor, tentación y sanidad emocional es crucial para la salud de tu rebaño.\n\nEstas predicaciones rompen el silencio sobre batallas que muchos enfrentan en secreto, ofreciendo esperanza bíblica y comunidad de apoyo. No son temas cómodos, pero son absolutamente necesarios.\n\nAbordar batallas internas con honestidad pastoral comunica que tu iglesia es un hospital para pecadores, no un museo de santos, donde la gracia de Dios encuentra a las personas en sus luchas más profundas.',
    '["Temor", "Tentación", "Perdón personal", "Sanidad emocional"]'::jsonb,
    false,
    12
  ),
  (
    'Temporadas Especiales',
    '📅',
    'El calendario cristiano ofrece oportunidades estratégicas para predicar verdades del evangelio que resuenan con temporadas culturales. Aprovechar estos momentos maximiza el impacto de tu predicación.\n\nSemana Santa, Navidad y Año Nuevo son momentos cuando personas que normalmente no asisten a la iglesia están más abiertas a visitarla. Estas series están diseñadas para ser evangelísticas y edificantes simultáneamente.\n\nPredicar intencionalmente durante temporadas especiales mantiene a tu congregación enfocada en el significado profundo detrás de las celebraciones, evitando que se pierdan en el comercialismo cultural.',
    '["Semana Santa", "Navidad", "Año Nuevo", "Acción de Gracias"]'::jsonb,
    false,
    13
  ),
  (
    'Temas Difíciles',
    '🔴',
    'Algunos temas son tan delicados que requieren extrema sensibilidad pastoral y preparación especial. Sin embargo, ignorarlos deja a tu congregación sin guía cuando más la necesitan.\n\nEstas predicaciones abordan realidades dolorosas como divorcio, suicidio, abuso y adicciones con compasión bíblica. No hay respuestas fáciles, pero la iglesia debe ser refugio donde se puede hablar honestamente sobre estas tragedias.\n\nTe recomendamos buscar capacitación adicional y quizá consultar con profesionales antes de predicar sobre estos temas. El objetivo es traer esperanza y sanidad, nunca añadir más dolor.',
    '["Divorcio", "Suicidio", "Abuso", "Adicciones", "Pérdida de hijo", "Infidelidad", "Homosexualidad", "Aborto"]'::jsonb,
    false,
    14
  )
ON CONFLICT DO NOTHING;