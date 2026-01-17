import { useState, useEffect } from 'react';
import { BookOpen, Search, ChevronDown, ChevronUp, Copy, Check, BookMarked, AlertTriangle, X, Info, Link as LinkIcon, CheckCircle, Star, Clock, Loader2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { generateBiblicalExegesis, BibleAnalysis } from '../services/aiService';
import { supabase } from '../lib/supabase';
import UpgradeModal from '../components/UpgradeModal';
import { sendEnchargeEvent } from '../utils/encharge';

type AnalysisHistory = {
  id: string;
  bible_reference: string;
  full_analysis: BibleAnalysis;
  is_favorite: boolean;
  created_at: string;
};

export default function Exegeta() {
  const { profile, user } = useAuth();
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<BibleAnalysis | null>(null);
  const [error, setError] = useState('');
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [copiedSection, setCopiedSection] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<AnalysisHistory[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);

  useEffect(() => {
    if (profile) {
      loadHistory();
    }
  }, [profile]);

  const loadHistory = async () => {
    try {
      const query = supabase
        .from('biblical_analyses')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (showFavorites) {
        query.eq('is_favorite', true);
      }

      const { data, error } = await query;

      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      console.error('Error loading history:', err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [showFavorites]);

  const handleAnalyze = async () => {
    if (!reference.trim()) {
      setError('Por favor ingresa una referencia bíblica');
      return;
    }

    if (profile?.plan === 'free' && !profile?.is_admin && profile?.trial_exegesis_used) {
      setShowUpgrade(true);
      return;
    }

    setLoading(true);
    setError('');
    setAnalysis(null);

    try {
      const result = await generateBiblicalExegesis(reference.trim());
      setAnalysis(result);
      setExpandedSections({
        section1: true,
        section2: false,
        section3: false,
        section4: false,
        section5: false,
        section6: false,
        section7: false,
        section8: false,
        section9: false,
      });

      if (profile?.plan === 'free' && !profile?.is_admin && !profile?.trial_exegesis_used && user) {
        await supabase
          .from('profiles')
          .update({ trial_exegesis_used: true })
          .eq('id', user.id);

        sendEnchargeEvent('trial.exegeta_used', user.email || '');
      }

      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar análisis');
    } finally {
      setLoading(false);
    }
  };

  const handleCopySection = async (sectionName: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedSection(sectionName);
      setTimeout(() => setCopiedSection(''), 2000);
    } catch (err) {
      console.error('Error copying:', err);
    }
  };

  const handleCopyAll = async () => {
    if (!analysis) return;

    const fullText = `
ANÁLISIS BÍBLICO: ${reference}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📖 TEXTO BÍBLICO
${analysis.textoBiblico}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔍 CONTEXTO HISTÓRICO
Autor: ${analysis.contextoHistorico.autor}
Audiencia: ${analysis.contextoHistorico.audiencia}
Fecha: ${analysis.contextoHistorico.fecha}
Situación: ${analysis.contextoHistorico.situacion}
Propósito: ${analysis.contextoHistorico.proposito}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📚 PALABRAS CLAVE
${analysis.palabrasClave.map(p => `• ${p.original} (${p.transliteracion}): ${p.significado}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✝️ DESDE EL NUEVO PACTO
${analysis.desdeNuevoPacto}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ ERRORES COMUNES
${analysis.erroresComunes.map((e, i) => `${i + 1}. ${e}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

❌ CÓMO NO PREDICAR
${analysis.comoNOpredicar.map((e, i) => `${i + 1}. ${e}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ℹ️ PERSPECTIVAS NO ALINEADAS
${analysis.perspectivasNoAlineadas}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔗 REFERENCIAS CRUZADAS
${analysis.referenciasCruzadas.map((r, i) => `${i + 1}. ${r}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ CÓMO SÍ PREDICAR
${analysis.comoSIpredicar.map((p, i) => `${i + 1}. ${p}`).join('\n')}
    `.trim();

    await handleCopySection('all', fullText);
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleFavorite = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('biblical_analyses')
        .update({ is_favorite: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      loadHistory();
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  const loadFromHistory = (item: AnalysisHistory) => {
    setReference(item.bible_reference);
    setAnalysis(item.full_analysis);
    setExpandedSections({
      section1: true,
      section2: false,
      section3: false,
      section4: false,
      section5: false,
      section6: false,
      section7: false,
      section8: false,
      section9: false,
    });
  };

  const SectionHeader = ({
    sectionKey,
    icon: Icon,
    title,
    content
  }: {
    sectionKey: string;
    icon: any;
    title: string;
    content: string;
  }) => {
    const isExpanded = expandedSections[sectionKey];
    const isCopied = copiedSection === sectionKey;

    return (
      <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
        <div
          className="flex items-center justify-between p-4 cursor-pointer bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] text-white"
          onClick={() => toggleSection(sectionKey)}
        >
          <div className="flex items-center space-x-3">
            <Icon className="w-5 h-5 text-[#d4af38]" />
            <h3 className="font-semibold">{title}</h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCopySection(sectionKey, content);
              }}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-green-300" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </div>
        </div>
        {isExpanded && (
          <div className="p-6 text-gray-700 leading-relaxed">
            {content}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-2">
          <BookOpen className="w-8 h-8 text-[#d4af38]" />
          <h1 className="text-3xl font-bold text-[#1e3a5f]">El Exégeta Bíblico</h1>
        </div>
        <p className="text-gray-600">Profundiza en la Palabra desde el Nuevo Pacto</p>
        {profile?.plan === 'free' && !profile?.is_admin && (
          <div className="mt-3">
            {!profile?.trial_exegesis_used ? (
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Referencia Bíblica
            </label>
            <textarea
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Ej: Efesios 2:8-9, Juan 3:16, Romanos 8:1"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#d4af38] focus:border-transparent resize-none"
              rows={2}
            />
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="mt-4 w-full bg-[#1e3a5f] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#2d4f7f] transition-colors disabled:bg-gray-400 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analizando...</span>
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  <span>
                    {profile?.plan === 'free' && !profile?.is_admin && !profile?.trial_exegesis_used
                      ? 'Usar mi prueba gratuita'
                      : 'Analizar Pasaje'}
                  </span>
                </>
              )}
            </button>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                {error}
              </div>
            )}
          </div>

          {analysis && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-[#1e3a5f]">Análisis Completo</h2>
                <button
                  onClick={handleCopyAll}
                  className="flex items-center space-x-2 px-4 py-2 bg-[#d4af38] text-white rounded-lg hover:bg-[#c49d2e] transition-colors"
                >
                  {copiedSection === 'all' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar Todo</span>
                    </>
                  )}
                </button>
              </div>

              <SectionHeader
                sectionKey="section1"
                icon={BookOpen}
                title="1. Texto Bíblico"
                content={analysis.textoBiblico}
              />

              <SectionHeader
                sectionKey="section2"
                icon={Search}
                title="2. Contexto Histórico"
                content={`Autor: ${analysis.contextoHistorico.autor}\n\nAudiencia: ${analysis.contextoHistorico.audiencia}\n\nFecha: ${analysis.contextoHistorico.fecha}\n\nSituación: ${analysis.contextoHistorico.situacion}\n\nPropósito: ${analysis.contextoHistorico.proposito}`}
              />

              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] text-white"
                  onClick={() => toggleSection('section3')}
                >
                  <div className="flex items-center space-x-3">
                    <BookMarked className="w-5 h-5 text-[#d4af38]" />
                    <h3 className="font-semibold">3. Palabras Clave</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopySection(
                          'section3',
                          analysis.palabrasClave.map(p => `${p.original} (${p.transliteracion}): ${p.significado}`).join('\n')
                        );
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      {copiedSection === 'section3' ? (
                        <Check className="w-4 h-4 text-green-300" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    {expandedSections.section3 ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </div>
                {expandedSections.section3 && (
                  <div className="p-6">
                    <div className="space-y-4">
                      {analysis.palabrasClave.map((palabra, index) => (
                        <div key={index} className="border-l-4 border-[#d4af38] pl-4">
                          <div className="font-semibold text-[#1e3a5f]">{palabra.original}</div>
                          <div className="text-sm text-gray-600 italic">{palabra.transliteracion}</div>
                          <div className="mt-1 text-gray-700">{palabra.significado}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <SectionHeader
                sectionKey="section4"
                icon={CheckCircle}
                title="4. Desde el Nuevo Pacto"
                content={analysis.desdeNuevoPacto}
              />

              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] text-white"
                  onClick={() => toggleSection('section5')}
                >
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="w-5 h-5 text-[#d4af38]" />
                    <h3 className="font-semibold">5. Errores Comunes</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopySection('section5', analysis.erroresComunes.join('\n\n'));
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      {copiedSection === 'section5' ? (
                        <Check className="w-4 h-4 text-green-300" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    {expandedSections.section5 ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </div>
                {expandedSections.section5 && (
                  <div className="p-6">
                    <ul className="space-y-3">
                      {analysis.erroresComunes.map((error, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <X className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                          <span className="text-gray-700">{error}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] text-white"
                  onClick={() => toggleSection('section6')}
                >
                  <div className="flex items-center space-x-3">
                    <X className="w-5 h-5 text-[#d4af38]" />
                    <h3 className="font-semibold">6. Cómo NO Predicar</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopySection('section6', analysis.comoNOpredicar.join('\n\n'));
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      {copiedSection === 'section6' ? (
                        <Check className="w-4 h-4 text-green-300" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    {expandedSections.section6 ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </div>
                {expandedSections.section6 && (
                  <div className="p-6 bg-red-50">
                    <ul className="space-y-3">
                      {analysis.comoNOpredicar.map((item, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <X className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <span className="text-gray-700">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <SectionHeader
                sectionKey="section7"
                icon={Info}
                title="7. Perspectivas No Alineadas"
                content={analysis.perspectivasNoAlineadas}
              />

              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] text-white"
                  onClick={() => toggleSection('section8')}
                >
                  <div className="flex items-center space-x-3">
                    <LinkIcon className="w-5 h-5 text-[#d4af38]" />
                    <h3 className="font-semibold">8. Referencias Cruzadas</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopySection('section8', analysis.referenciasCruzadas.join('\n'));
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      {copiedSection === 'section8' ? (
                        <Check className="w-4 h-4 text-green-300" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    {expandedSections.section8 ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </div>
                {expandedSections.section8 && (
                  <div className="p-6">
                    <ul className="space-y-2">
                      {analysis.referenciasCruzadas.map((ref, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <LinkIcon className="w-4 h-4 text-[#d4af38] flex-shrink-0 mt-1" />
                          <span className="text-gray-700">{ref}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] text-white"
                  onClick={() => toggleSection('section9')}
                >
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-[#d4af38]" />
                    <h3 className="font-semibold">9. Cómo SÍ Predicar</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopySection('section9', analysis.comoSIpredicar.join('\n\n'));
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      {copiedSection === 'section9' ? (
                        <Check className="w-4 h-4 text-green-300" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    {expandedSections.section9 ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </div>
                {expandedSections.section9 && (
                  <div className="p-6 bg-green-50">
                    <ul className="space-y-3">
                      {analysis.comoSIpredicar.map((item, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          <span className="text-gray-700">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#1e3a5f] flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>Historial</span>
              </h3>
              <button
                onClick={() => setShowFavorites(!showFavorites)}
                className={`p-2 rounded-lg transition-colors ${
                  showFavorites ? 'bg-[#d4af38] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Star className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {history.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">
                  {showFavorites ? 'No hay favoritos' : 'No hay análisis previos'}
                </p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="border border-gray-200 rounded-lg p-3 hover:border-[#d4af38] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className="flex-1"
                        onClick={() => loadFromHistory(item)}
                      >
                        <div className="font-semibold text-[#1e3a5f] text-sm">
                          {item.bible_reference}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {new Date(item.created_at).toLocaleDateString('es-ES')}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(item.id, item.is_favorite);
                        }}
                        className="ml-2"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            item.is_favorite ? 'fill-[#d4af38] text-[#d4af38]' : 'text-gray-400'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {showUpgrade && (
        <UpgradeModal
          isOpen={showUpgrade}
          onClose={() => setShowUpgrade(false)}
          message="Ya usaste tu prueba gratuita del Exégeta Bíblico. Con el Plan Pastor ($14.99/mes) obtienes acceso ilimitado a análisis bíblicos profundos desde el Nuevo Pacto."
        />
      )}
    </div>
  );
}
