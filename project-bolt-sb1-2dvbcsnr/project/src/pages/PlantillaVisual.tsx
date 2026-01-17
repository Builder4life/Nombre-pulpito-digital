import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Square, Smartphone, Monitor, Download, Loader2, CheckCircle } from 'lucide-react';
import { toPng } from 'html-to-image';
import { supabase, Sermon } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import UpgradeModal from '../components/UpgradeModal';
import { useUpgradeModal } from '../hooks/useUpgradeModal';
import { sendEnchargeEvent } from '../utils/encharge';
import { useModal } from '../contexts/ModalContext';

type Format = {
  id: 'post' | 'story' | 'slide';
  label: string;
  width: number;
  height: number;
  icon: typeof Square;
};

type Style = {
  id: 'centrado' | 'lateral' | 'titulo';
  label: string;
};

type ColorTheme = {
  id: string;
  name: string;
  background: string;
  text: string;
  emphasis: string;
};

const formats: Format[] = [
  { id: 'post', label: 'Post 1:1', width: 1080, height: 1080, icon: Square },
  { id: 'story', label: 'Story 9:16', width: 1080, height: 1920, icon: Smartphone },
  { id: 'slide', label: 'Slide 16:9', width: 1920, height: 1080, icon: Monitor },
];

const styles: Style[] = [
  { id: 'centrado', label: 'Centrado' },
  { id: 'lateral', label: 'Lateral' },
  { id: 'titulo', label: 'Título' },
];

const colorThemes: ColorTheme[] = [
  { id: 'oceano', name: 'Océano', background: '#1e3a5f', text: '#ffffff', emphasis: '#d4af38' },
  { id: 'amanecer', name: 'Amanecer', background: '#d4af38', text: '#1e3a5f', emphasis: '#ffffff' },
  { id: 'puro', name: 'Puro', background: '#ffffff', text: '#1e3a5f', emphasis: '#d4af38' },
  { id: 'noche', name: 'Noche', background: '#0f1f3a', text: '#ffffff', emphasis: '#d4af38' },
  { id: 'tierra', name: 'Tierra', background: '#5d4037', text: '#ffffff', emphasis: '#d4af38' },
  { id: 'cielo', name: 'Cielo', background: '#87ceeb', text: '#1e3a5f', emphasis: '#ffffff' },
];

export default function PlantillaVisual() {
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const { showUpgradeModal, openUpgradeModal, closeUpgradeModal } = useUpgradeModal();
  const modal = useModal();

  const [selectedFormat, setSelectedFormat] = useState<Format>(formats[0]);
  const [selectedStyle, setSelectedStyle] = useState<Style>(styles[0]);
  const [selectedTheme, setSelectedTheme] = useState<ColorTheme>(colorThemes[0]);
  const [mainText, setMainText] = useState('');
  const [secondaryText, setSecondaryText] = useState('');
  const [bibleReference, setBibleReference] = useState('');
  const [wordsToEmphasize, setWordsToEmphasize] = useState('');
  const [signature, setSignature] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const captureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sermonId = searchParams.get('sermon');
    const contentId = searchParams.get('content');
    const textoParam = searchParams.get('texto');

    if (textoParam) {
      setMainText(decodeURIComponent(textoParam));
      setLoading(false);
    } else if (sermonId) {
      loadSermonData(sermonId);
    } else if (contentId) {
      loadContentData(contentId);
    } else {
      setLoading(false);
    }
  }, [searchParams]);

  const loadSermonData = async (sermonId: string) => {
    try {
      const { data, error } = await supabase
        .from('sermons')
        .select('*')
        .eq('id', sermonId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setMainText(data.title || '');
        setSecondaryText(data.content?.introduction || '');
      }
    } catch (error) {
      console.error('Error loading sermon:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadContentData = async (contentId: string) => {
    try {
      const { data, error } = await supabase
        .from('generated_content')
        .select('*')
        .eq('id', contentId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setMainText(data.content || '');
      }
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  };

  const emphasizeWords = (text: string): JSX.Element[] => {
    if (!wordsToEmphasize.trim()) {
      return [<span key="full">{text}</span>];
    }

    const keywords = wordsToEmphasize
      .split(',')
      .map(word => word.trim())
      .filter(word => word.length > 0);

    if (keywords.length === 0) {
      return [<span key="full">{text}</span>];
    }

    const regex = new RegExp(`\\b(${keywords.join('|')})\\b`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, index) => {
      const isKeyword = keywords.some(
        keyword => keyword.toLowerCase() === part.toLowerCase()
      );

      if (isKeyword) {
        return (
          <span
            key={index}
            style={{
              fontWeight: 'bold',
              textTransform: 'uppercase',
              color: selectedTheme.emphasis,
            }}
          >
            {part}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  const getUsageLimit = () => {
    if (!profile) return { used: 0, limit: 1, trialUsed: false };
    const trialUsed = profile.trial_plantillas_used || false;
    return {
      used: trialUsed ? 1 : 0,
      limit: profile.plan === 'pastor' || profile.is_admin ? Infinity : 1,
      trialUsed,
    };
  };

  const canDownload = () => {
    if (profile?.plan === 'pastor' || profile?.is_admin) return true;
    return !profile?.trial_plantillas_used;
  };

  const handleDownload = async () => {
    if (!captureRef.current || !user || !profile) {
      console.error('Missing required refs or auth data:', {
        hasCaptureRef: !!captureRef.current,
        hasUser: !!user,
        hasProfile: !!profile,
      });
      return;
    }

    if (!canDownload()) {
      openUpgradeModal();
      return;
    }

    setIsGenerating(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 100));

      console.log('Capturing element with dimensions:', {
        width: captureRef.current.offsetWidth,
        height: captureRef.current.offsetHeight,
        format: selectedFormat,
      });

      const dataUrl = await toPng(captureRef.current, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: true,
        skipFonts: false,
        backgroundColor: selectedTheme.background,
      });

      const link = document.createElement('a');
      link.download = `plantilla-${selectedFormat.id}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();

      if (profile?.plan === 'free' && !profile?.is_admin && !profile?.trial_plantillas_used) {
        const { error } = await supabase
          .from('profiles')
          .update({ trial_plantillas_used: true })
          .eq('id', user.id);

        if (error) throw error;

        sendEnchargeEvent('trial.plantillas_used', user.email || '');
      }

      modal.showSuccess('Plantilla descargada exitosamente');
      setTimeout(() => setShowSuccessModal(false), 2000);
    } catch (error) {
      console.error('Error generating template:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      modal.showError('Error al generar la plantilla. Por favor, intenta de nuevo.');
    } finally {
      setIsGenerating(false);
    }
  };

  const renderPreviewContent = () => {
    const style = selectedStyle.id;
    const theme = selectedTheme;

    const baseStyles: React.CSSProperties = {
      width: `${selectedFormat.width}px`,
      height: `${selectedFormat.height}px`,
      backgroundColor: theme.background,
      color: theme.text,
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
    };

    if (style === 'centrado') {
      return (
        <div style={baseStyles}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '80px',
              textAlign: 'center',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '80px' : '60px',
                  fontWeight: 'bold',
                  lineHeight: 1.2,
                  marginBottom: '40px',
                }}
              >
                {emphasizeWords(mainText || 'Tu texto principal aquí')}
              </div>
              {secondaryText && (
                <div
                  style={{
                    fontSize: selectedFormat.id === 'slide' ? '40px' : '32px',
                    lineHeight: 1.4,
                    opacity: 0.9,
                    marginBottom: '30px',
                  }}
                >
                  {secondaryText}
                </div>
              )}
              {bibleReference && (
                <div
                  style={{
                    fontSize: selectedFormat.id === 'slide' ? '32px' : '28px',
                    fontStyle: 'italic',
                    opacity: 0.8,
                  }}
                >
                  — {bibleReference}
                </div>
              )}
            </div>
          </div>
          {signature && (
            <div
              style={{
                padding: '40px',
                paddingTop: '20px',
                textAlign: 'center',
                borderTop: `2px solid ${theme.text}`,
                marginLeft: '200px',
                marginRight: '200px',
                opacity: 0.8,
              }}
            >
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '40px' : '32px',
                  fontWeight: '600',
                }}
              >
                {signature}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (style === 'lateral') {
      return (
        <div style={baseStyles}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              paddingLeft: '100px',
              paddingRight: '100px',
              paddingTop: '80px',
              paddingBottom: '80px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '72px' : '56px',
                  fontWeight: 'bold',
                  lineHeight: 1.3,
                  marginBottom: '30px',
                }}
              >
                {emphasizeWords(mainText || 'Tu texto principal aquí')}
              </div>
              {secondaryText && (
                <div
                  style={{
                    fontSize: selectedFormat.id === 'slide' ? '36px' : '28px',
                    lineHeight: 1.4,
                    opacity: 0.9,
                    marginBottom: '30px',
                  }}
                >
                  {secondaryText}
                </div>
              )}
              {bibleReference && (
                <div
                  style={{
                    fontSize: selectedFormat.id === 'slide' ? '32px' : '28px',
                    fontStyle: 'italic',
                    opacity: 0.8,
                  }}
                >
                  — {bibleReference}
                </div>
              )}
            </div>
          </div>
          {signature && (
            <div
              style={{
                padding: '40px',
                paddingTop: '20px',
                textAlign: 'center',
                borderTop: `2px solid ${theme.text}`,
                marginLeft: '100px',
                marginRight: '100px',
                opacity: 0.8,
              }}
            >
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '40px' : '32px',
                  fontWeight: '600',
                }}
              >
                {signature}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (style === 'titulo') {
      return (
        <div style={baseStyles}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '80px',
            }}
          >
            <div
              style={{
                fontSize: selectedFormat.id === 'slide' ? '96px' : '72px',
                fontWeight: 'bold',
                textTransform: 'uppercase',
                lineHeight: 1.1,
                marginBottom: '40px',
                letterSpacing: '2px',
              }}
            >
              {emphasizeWords(mainText || 'TU TÍTULO AQUÍ')}
            </div>
            <div
              style={{
                width: '200px',
                height: '4px',
                backgroundColor: theme.emphasis,
                marginBottom: '40px',
              }}
            />
            {secondaryText && (
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '40px' : '32px',
                  lineHeight: 1.5,
                  opacity: 0.9,
                  marginBottom: '30px',
                }}
              >
                {secondaryText}
              </div>
            )}
            {bibleReference && (
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '32px' : '28px',
                  fontStyle: 'italic',
                  opacity: 0.8,
                }}
              >
                — {bibleReference}
              </div>
            )}
          </div>
          {signature && (
            <div
              style={{
                padding: '40px',
                paddingTop: '20px',
                textAlign: 'center',
                borderTop: `2px solid ${theme.text}`,
                marginLeft: '80px',
                marginRight: '80px',
                opacity: 0.8,
              }}
            >
              <div
                style={{
                  fontSize: selectedFormat.id === 'slide' ? '40px' : '32px',
                  fontWeight: '600',
                }}
              >
                {signature}
              </div>
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  const { used, limit } = getUsageLimit();
  const isUnlimited = limit === Infinity;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a5f]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Plantillas Visuales</h2>
        <p className="text-gray-600">
          Crea diseños profesionales para redes sociales en segundos
        </p>
        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
          <p className="text-sm text-blue-800 font-medium">
            🚧 Función en desarrollo - La descarga de plantillas estará disponible próximamente
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-4">Formato</h3>
            <div className="flex flex-wrap gap-3">
              {formats.map((format) => (
                <button
                  key={format.id}
                  onClick={() => setSelectedFormat(format)}
                  className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-semibold transition-all ${
                    selectedFormat.id === format.id
                      ? 'bg-[#1e3a5f] text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <format.icon className="w-5 h-5" />
                  <span>{format.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-4">Estilo</h3>
            <div className="flex flex-wrap gap-3">
              {styles.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style)}
                  className={`px-4 py-3 rounded-lg font-semibold transition-all ${
                    selectedStyle.id === style.id
                      ? 'bg-[#1e3a5f] text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-4">Tema de Color</h3>
            <div className="flex flex-wrap gap-3">
              {colorThemes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setSelectedTheme(theme)}
                  className={`relative group`}
                  title={theme.name}
                >
                  <div
                    className={`w-12 h-12 rounded-full transition-all ${
                      selectedTheme.id === theme.id
                        ? 'ring-4 ring-[#d4af38] ring-offset-2'
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: theme.background }}
                  />
                  <span className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {theme.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-4">Contenido</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Texto Principal *
                </label>
                <textarea
                  value={mainText}
                  onChange={(e) => setMainText(e.target.value)}
                  placeholder="Ejemplo: La fe mueve montañas"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#1e3a5f] focus:outline-none resize-none"
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Texto Secundario (opcional)
                </label>
                <textarea
                  value={secondaryText}
                  onChange={(e) => setSecondaryText(e.target.value)}
                  placeholder="Ejemplo: Confía en Dios incluso cuando no entiendas el camino"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#1e3a5f] focus:outline-none resize-none"
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Referencia Bíblica (opcional)
                </label>
                <input
                  type="text"
                  value={bibleReference}
                  onChange={(e) => setBibleReference(e.target.value)}
                  placeholder="Ejemplo: Mateo 17:20"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#1e3a5f] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Palabras a Resaltar (opcional)
                </label>
                <input
                  type="text"
                  value={wordsToEmphasize}
                  onChange={(e) => setWordsToEmphasize(e.target.value)}
                  placeholder="Ejemplo: fe, montañas"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#1e3a5f] focus:outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Separa las palabras con comas
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Firma (opcional)
                </label>
                <input
                  type="text"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="Tu nombre o el de tu iglesia"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#1e3a5f] focus:outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Aparecerá al pie de la plantilla
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-[#1e3a5f]">Vista Previa</h3>
              <button
                disabled
                className="flex items-center space-x-2 bg-gray-400 text-white px-6 py-3 rounded-lg font-semibold shadow-md cursor-not-allowed opacity-75"
              >
                <Download className="w-5 h-5" />
                <span>Próximamente</span>
              </button>
            </div>

            <div className="bg-gray-100 rounded-lg p-6 flex items-center justify-center min-h-[600px]">
              <div className="relative" style={{
                maxWidth: '100%',
                maxHeight: '550px',
              }}>
                <div
                  className="shadow-2xl rounded-lg overflow-hidden"
                  style={{
                    width: selectedFormat.id === 'story' ? '250px' :
                           selectedFormat.id === 'post' ? '400px' : '500px',
                    aspectRatio: `${selectedFormat.width}/${selectedFormat.height}`,
                  }}
                >
                  <div
                    ref={previewRef}
                    style={{
                      transform: `scale(${
                        selectedFormat.id === 'story' ? 250/selectedFormat.width :
                        selectedFormat.id === 'post' ? 400/selectedFormat.width :
                        500/selectedFormat.width
                      })`,
                      transformOrigin: 'top left',
                      width: `${selectedFormat.width}px`,
                      height: `${selectedFormat.height}px`,
                    }}
                  >
                    {renderPreviewContent()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={closeUpgradeModal}
        feature="plantillas visuales ilimitadas"
      />

      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <div
          ref={captureRef}
          style={{
            width: `${selectedFormat.width}px`,
            height: `${selectedFormat.height}px`,
          }}
        >
          {renderPreviewContent()}
        </div>
      </div>
    </div>
  );
}
