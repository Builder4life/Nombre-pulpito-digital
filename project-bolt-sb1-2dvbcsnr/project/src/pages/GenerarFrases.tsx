import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Sparkles, Copy, Check, Palette, RefreshCw, Loader2 } from 'lucide-react';
import { supabase, Sermon } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { generatePhrases, sermonToText } from '../services/aiService';
import UpgradeModal from '../components/UpgradeModal';
import { useUpgradeModal } from '../hooks/useUpgradeModal';
import { sendEnchargeEvent } from '../utils/encharge';

export default function GenerarFrases() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { showUpgradeModal, openUpgradeModal, closeUpgradeModal } = useUpgradeModal();

  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [selectedSermon, setSelectedSermon] = useState<Sermon | null>(null);
  const [phraseCount, setPhraseCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [loadingSermons, setLoadingSermons] = useState(true);
  const [generatedPhrases, setGeneratedPhrases] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSermons();
  }, [user]);

  useEffect(() => {
    const sermonId = searchParams.get('sermon');
    if (sermonId && sermons.length > 0) {
      const sermon = sermons.find(s => s.id === sermonId);
      if (sermon) {
        setSelectedSermon(sermon);
      }
    }
  }, [searchParams, sermons]);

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
      setError('Error al cargar las predicaciones');
    } finally {
      setLoadingSermons(false);
    }
  };

  const getUsageLimit = () => {
    if (!profile) return { used: 0, limit: 1, trialUsed: false };
    const trialUsed = profile.trial_phrases_used || false;
    return {
      used: trialUsed ? 1 : 0,
      limit: profile.plan === 'pastor' || profile.is_admin ? Infinity : 1,
      trialUsed,
    };
  };

  const canGenerate = () => {
    if (profile?.plan === 'pastor' || profile?.is_admin) return true;
    return !profile?.trial_phrases_used;
  };

  const handleGenerate = async () => {
    if (!selectedSermon) {
      setError('Por favor selecciona una predicación');
      return;
    }

    if (!canGenerate()) {
      openUpgradeModal();
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedPhrases([]);

    try {
      const sermonContent = sermonToText({
        title: selectedSermon.title,
        introduction: selectedSermon.content.introduction || '',
        points: selectedSermon.content.points || [],
        conclusion: selectedSermon.content.conclusion || '',
        application: selectedSermon.content.application || '',
      });

      const result = await generatePhrases(
        selectedSermon.id,
        sermonContent,
        selectedSermon.title,
        phraseCount
      );

      setGeneratedPhrases(result.phrases);

      if (profile?.plan === 'free' && !profile?.is_admin && !profile?.trial_phrases_used && user) {
        await supabase
          .from('profiles')
          .update({ trial_phrases_used: true })
          .eq('id', user.id);

        sendEnchargeEvent('trial.frases_used', user.email || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar frases');
      if (err instanceof Error && err.message.includes('límite mensual')) {
        openUpgradeModal();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPhrase = async (phrase: string, index: number) => {
    try {
      await navigator.clipboard.writeText(phrase);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.error('Error copying phrase:', err);
    }
  };

  const handleCopyAll = async () => {
    if (generatedPhrases.length === 0) return;

    const allPhrases = `Frases de: ${selectedSermon?.title || 'Sin título'}

${generatedPhrases.map((phrase, index) => `${index + 1}. ${phrase}`).join('\n\n')}`;

    try {
      await navigator.clipboard.writeText(allPhrases);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch (err) {
      console.error('Error copying all phrases:', err);
    }
  };

  const handleCreateTemplate = (phrase: string) => {
    const encodedPhrase = encodeURIComponent(phrase);
    navigate(`/dashboard/plantilla-visual?texto=${encodedPhrase}`);
  };

  const { used, limit } = getUsageLimit();
  const isUnlimited = limit === Infinity;

  if (loadingSermons) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a5f]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-2">
          <Sparkles className="w-8 h-8 text-[#d4af38]" />
          <h2 className="text-3xl font-bold text-[#1e3a5f]">Generador de Frases</h2>
        </div>
        <p className="text-gray-600">
          Extrae frases poderosas de tus predicaciones listas para redes sociales
        </p>
        {profile?.plan === 'free' && !profile?.is_admin && (
          <div className="mt-3">
            {!profile?.trial_phrases_used ? (
              <div className="inline-block bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                <p className="text-sm text-green-800 font-medium">
                  ✨ Tienes 1 prueba gratuita de esta herramienta
                </p>
              </div>
            ) : (
              <div className="inline-block bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                <p className="text-sm text-red-800 font-medium">
                  🔒 Ya usaste tu prueba gratuita
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Selecciona una predicación *
            </label>
            {sermons.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No tienes predicaciones guardadas aún.</p>
                <p className="text-sm mt-2">Crea tu primera predicación para generar frases.</p>
              </div>
            ) : (
              <select
                value={selectedSermon?.id || ''}
                onChange={(e) => {
                  const sermon = sermons.find(s => s.id === e.target.value);
                  setSelectedSermon(sermon || null);
                  setGeneratedPhrases([]);
                }}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#1e3a5f] focus:outline-none"
              >
                <option value="">-- Selecciona una predicación --</option>
                {sermons.map((sermon) => (
                  <option key={sermon.id} value={sermon.id}>
                    {sermon.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Cantidad de frases
            </label>
            <div className="flex space-x-3">
              {[5, 10, 15].map((count) => (
                <button
                  key={count}
                  onClick={() => setPhraseCount(count)}
                  className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all ${
                    phraseCount === count
                      ? 'bg-[#1e3a5f] text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={loading || !selectedSermon}
            className="w-full flex items-center justify-center space-x-2 bg-[#d4af38] text-white px-6 py-4 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Generando frases...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>
                  {profile?.plan === 'free' && !profile?.is_admin && !profile?.trial_phrases_used
                    ? 'Usar mi prueba'
                    : 'Generar Frases'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {generatedPhrases.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-[#1e3a5f] flex items-center space-x-2">
                <Sparkles className="w-6 h-6 text-[#d4af38]" />
                <span>Frases Generadas</span>
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Predicación: {selectedSermon?.title}
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleCopyAll}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-all font-semibold"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-green-600">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar Todas</span>
                  </>
                )}
              </button>
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-[#1e3a5f] hover:bg-[#2d4f7f] text-white rounded-lg transition-all font-semibold disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>Regenerar</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {generatedPhrases.map((phrase, index) => (
              <div
                key={index}
                className="border-2 border-gray-200 rounded-lg p-5 hover:border-[#d4af38] transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-sm font-bold text-[#d4af38] bg-[#d4af38]/10 px-3 py-1 rounded-full">
                    {index + 1}
                  </span>
                </div>
                <p className="text-lg text-gray-800 mb-4 leading-relaxed">
                  {phrase}
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleCopyPhrase(phrase, index)}
                    className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-all font-semibold text-sm"
                  >
                    {copiedIndex === index ? (
                      <>
                        <Check className="w-4 h-4 text-green-600" />
                        <span className="text-green-600">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleCreateTemplate(phrase)}
                    className="flex items-center space-x-2 px-4 py-2 bg-[#d4af38] hover:bg-[#c19d2f] text-white rounded-lg transition-all font-semibold text-sm"
                  >
                    <Palette className="w-4 h-4" />
                    <span>Crear Plantilla</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={closeUpgradeModal}
        feature="generación de frases ilimitada"
      />
    </div>
  );
}
