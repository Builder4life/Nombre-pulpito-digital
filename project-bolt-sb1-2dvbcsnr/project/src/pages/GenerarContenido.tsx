import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Copy, Check, Sparkles, CheckCircle } from 'lucide-react';
import { supabase, Sermon } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { generateSocialContent, sermonToText } from '../services/aiService';
import UpgradeModal from '../components/UpgradeModal';
import { useUpgradeModal } from '../hooks/useUpgradeModal';
import { sendEnchargeEvent } from '../utils/encharge';
import { useModal } from '../contexts/ModalContext';

type ContentType = 'posts' | 'reels' | 'carousel';

export default function GenerarContenido() {
  const [searchParams] = useSearchParams();
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [selectedSermon, setSelectedSermon] = useState<string>('');
  const [customText, setCustomText] = useState('');
  const [activeTab, setActiveTab] = useState<ContentType>('posts');
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const { user, profile } = useAuth();
  const { showUpgradeModal, openUpgradeModal, closeUpgradeModal } = useUpgradeModal();
  const modal = useModal();

  const [content, setContent] = useState({
    posts: [] as string[],
    reels: [] as string[],
    carousel: [] as string[],
  });

  useEffect(() => {
    loadSermons();
    const sermonId = searchParams.get('sermon');
    if (sermonId) {
      setSelectedSermon(sermonId);
    }
  }, [user]);

  const loadSermons = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('sermons')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSermons(data || []);
    } catch (error) {
      console.error('Error loading sermons:', error);
    }
  };

  const handleGenerate = async () => {
    if (!selectedSermon && !customText.trim()) {
      modal.showError('Por favor selecciona una predicación o escribe un texto personalizado');
      return;
    }

    if (profile?.plan === 'free' && !profile?.is_admin && (profile?.monthly_content_count || 0) >= 3) {
      if (user?.email) {
        sendEnchargeEvent('limit.contenido_reached', user.email, {
          count: profile?.monthly_content_count || 0,
        });
      }
      openUpgradeModal();
      return;
    }

    setLoading(true);
    setSaveMessage(null);

    try {
      const sermon = sermons.find(s => s.id === selectedSermon);
      let sermonContent = '';

      if (sermon) {
        sermonContent = sermonToText({
          title: sermon.title,
          introduction: sermon.content.introduction || '',
          points: sermon.content.points || [],
          conclusion: sermon.content.conclusion || '',
          application: sermon.content.application || '',
        });
      } else {
        sermonContent = customText;
      }

      const [postsResult, reelsResult, carouselResult] = await Promise.all([
        generateSocialContent(sermonContent, 'posts', selectedSermon || undefined),
        generateSocialContent(sermonContent, 'reels', selectedSermon || undefined),
        generateSocialContent(sermonContent, 'carousel', selectedSermon || undefined),
      ]);

      setContent({
        posts: postsResult.items.length > 0 ? postsResult.items : ['Error al generar posts'],
        reels: reelsResult.items.length > 0 ? reelsResult.items : ['Error al generar reels'],
        carousel: carouselResult.items.length > 0 ? carouselResult.items : ['Error al generar carrusel'],
      });

      const allSaved = postsResult.saved && reelsResult.saved && carouselResult.saved;
      if (allSaved) {
        setSaveMessage('Contenido generado y guardado exitosamente');

        if (user) {
          await supabase
            .from('profiles')
            .update({
              monthly_content_count: (profile?.monthly_content_count || 0) + 1
            })
            .eq('id', user.id);

          if (user.email) {
            sendEnchargeEvent('content.generated', user.email, {
              platforms: 'posts,reels,carousel',
            });
          }
        }
      } else {
        setSaveMessage('Contenido generado pero no se pudo guardar en la base de datos');
      }

      setGenerated(true);
    } catch (error) {
      console.error('Error generating content:', error);
      modal.showError(error instanceof Error ? error.message : 'Error al generar contenido. Por favor intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (error) {
      console.error('Error copying text:', error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">
          Generar Contenido para Redes
        </h2>
        <p className="text-gray-600">
          Convierte tus predicaciones en contenido listo para compartir
        </p>
        {profile?.plan === 'free' && !profile?.is_admin && (
          <div className="mt-3 inline-block bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
            <p className="text-sm text-blue-800 font-medium">
              📊 Has usado {profile?.monthly_content_count || 0} de 3 contenidos este mes
            </p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
        <div className="mb-6">
          <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
            Selecciona una predicación
          </label>
          <select
            value={selectedSermon}
            onChange={(e) => setSelectedSermon(e.target.value)}
            disabled={generated}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            <option value="">-- Selecciona una predicación --</option>
            {sermons.map((sermon) => (
              <option key={sermon.id} value={sermon.id}>
                {sermon.title} ({new Date(sermon.created_at).toLocaleDateString('es-ES')})
              </option>
            ))}
          </select>
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-center mb-4">
            <div className="flex-1 border-t border-gray-300"></div>
            <span className="px-4 text-gray-500 font-semibold">O</span>
            <div className="flex-1 border-t border-gray-300"></div>
          </div>

          <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
            Escribe un texto personalizado
          </label>
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            disabled={generated}
            placeholder="Pega el texto de tu predicación o escribe el tema principal..."
            className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
        </div>

        {!generated && (
          <>
            {profile?.plan === 'free' && !profile?.is_admin && (profile?.monthly_content_count || 0) >= 3 ? (
              <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                <p className="text-red-800 font-semibold mb-2">
                  🔒 Llegaste al límite de 3 contenidos este mes
                </p>
                <p className="text-red-700 text-sm mb-4">
                  Actualiza a Pastor para contenido ilimitado, o espera hasta el próximo mes
                </p>
                <Link
                  to="/dashboard/plan"
                  className="block text-center w-full bg-[#d4af38] text-white px-6 py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold"
                >
                  Ver Plan Pastor
                </Link>
              </div>
            ) : (
              <button
                onClick={handleGenerate}
                disabled={loading || (!selectedSermon && !customText.trim())}
                className="w-full bg-[#d4af38] text-white px-8 py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-5 h-5" />
                <span>{loading ? 'Generando...' : 'Generar Contenido para Redes'}</span>
              </button>
            )}
          </>
        )}
      </div>

      {generated && (
        <div className="bg-white rounded-2xl shadow-lg p-8">
          {saveMessage && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-green-800 font-medium">{saveMessage}</p>
            </div>
          )}
          <div className="flex border-b border-gray-200 mb-6">
            <button
              onClick={() => setActiveTab('posts')}
              className={`px-6 py-3 font-semibold transition-colors ${
                activeTab === 'posts'
                  ? 'text-[#1e3a5f] border-b-2 border-[#d4af38]'
                  : 'text-gray-500 hover:text-[#1e3a5f]'
              }`}
            >
              Posts ({content.posts.length})
            </button>
            <button
              onClick={() => setActiveTab('reels')}
              className={`px-6 py-3 font-semibold transition-colors ${
                activeTab === 'reels'
                  ? 'text-[#1e3a5f] border-b-2 border-[#d4af38]'
                  : 'text-gray-500 hover:text-[#1e3a5f]'
              }`}
            >
              Reels ({content.reels.length})
            </button>
            <button
              onClick={() => setActiveTab('carousel')}
              className={`px-6 py-3 font-semibold transition-colors ${
                activeTab === 'carousel'
                  ? 'text-[#1e3a5f] border-b-2 border-[#d4af38]'
                  : 'text-gray-500 hover:text-[#1e3a5f]'
              }`}
            >
              Carrusel ({content.carousel.length})
            </button>
          </div>

          <div className="space-y-4">
            {content[activeTab].map((item, index) => (
              <div
                key={index}
                className="bg-gray-50 rounded-lg p-6 border-2 border-gray-200"
              >
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-[#1e3a5f]">
                    {activeTab === 'posts' && `Post ${index + 1}`}
                    {activeTab === 'reels' && `Script Reel ${index + 1}`}
                    {activeTab === 'carousel' && `Slide ${index + 1}`}
                  </h4>
                  <button
                    onClick={() => handleCopy(item, index)}
                    className="flex items-center space-x-2 bg-[#1e3a5f] text-white px-4 py-2 rounded-lg hover:bg-[#2d4f7f] transition-all text-sm font-semibold"
                  >
                    {copiedIndex === index ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {item}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={() => {
                setGenerated(false);
                setSelectedSermon('');
                setCustomText('');
                setSaveMessage(null);
              }}
              className="w-full bg-gray-200 text-[#1e3a5f] px-8 py-3 rounded-lg hover:bg-gray-300 transition-all font-semibold"
            >
              Generar Nuevo Contenido
            </button>
          </div>
        </div>
      )}

      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={closeUpgradeModal}
        message="Has alcanzado el límite de 3 generaciones de contenido por mes en el plan gratuito. Mejora tu plan para continuar."
      />
    </div>
  );
}
