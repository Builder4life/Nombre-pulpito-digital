import { useEffect, useState } from 'react';
import { BookOpen, AlertTriangle, Calendar, Eye, Edit, Trash2, Sparkles, Loader2, Save, FileText, ChevronDown, ChevronUp, CheckCircle } from 'lucide-react';
import { supabase, Category, SermonSeries, PreachingYearPlan } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import SeriesLockedScreen from '../components/SeriesLockedScreen';
import { generateSeriesPreview, generateIndividualSermon, saveGeneratedSeries, saveIndividualSermon, SeriesPreview, GeneratedSermon, SeriesPreviewResponse } from '../services/aiService';
import { sendEnchargeEvent } from '../utils/encharge';
import { useModal } from '../contexts/ModalContext';

type Period = {
  key: string;
  label: string;
  defaultFocus: string;
};

const PERIODS: Period[] = [
  { key: 'jan-feb', label: 'Ene-Feb', defaultFocus: 'Visión y Propósito' },
  { key: 'mar-apr', label: 'Mar-Abr', defaultFocus: 'Evangelio y Cruz' },
  { key: 'may-jun', label: 'May-Jun', defaultFocus: 'Relaciones y Familia' },
  { key: 'jul-ago', label: 'Jul-Ago', defaultFocus: 'Profundidad Doctrinal' },
  { key: 'sep-oct', label: 'Sep-Oct', defaultFocus: 'Servicio y Dones' },
  { key: 'nov-dec', label: 'Nov-Dic', defaultFocus: 'Gratitud y Esperanza' },
];

export default function Series() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [mySeries, setMySeries] = useState<SermonSeries[]>([]);
  const [yearPlan, setYearPlan] = useState<PreachingYearPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const [customSermonCount, setCustomSermonCount] = useState<4 | 6 | 8>(4);
  const [seriesPreview, setSeriesPreview] = useState<SeriesPreview | null>(null);
  const [generatedSermons, setGeneratedSermons] = useState<(GeneratedSermon | null)[]>([]);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [generatingSermons, setGeneratingSermons] = useState<Set<number>>(new Set());
  const [generatingAll, setGeneratingAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usageInfo, setUsageInfo] = useState<SeriesPreviewResponse['usage'] | null>(null);
  const [expandedSermons, setExpandedSermons] = useState<Set<number>>(new Set());
  const [currentContext, setCurrentContext] = useState<{
    category?: string;
    subtopic?: string;
    yearPlanId?: string;
  }>({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const { user, profile } = useAuth();
  const modal = useModal();

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadCategories(), loadMySeries(), loadYearPlan()]);
    setLoading(false);
  };

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('order_number', { ascending: true });

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadMySeries = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('sermon_series')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMySeries(data || []);
    } catch (error) {
      console.error('Error loading series:', error);
    }
  };

  const loadYearPlan = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('preaching_year_plan')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;

      const existingPeriods = new Set((data || []).map(p => p.period));
      const allPeriods = PERIODS.map(p => {
        const existing = data?.find(d => d.period === p.key);
        return existing || {
          id: '',
          user_id: user.id,
          period: p.key,
          focus: p.defaultFocus,
          series_id: null,
          status: 'sin_planificar' as const,
          updated_at: new Date().toISOString(),
        };
      });

      setYearPlan(allPeriods);
    } catch (error) {
      console.error('Error loading year plan:', error);
    }
  };

  const handleCategoryClick = (category: Category) => {
    setSelectedCategory(category);
    setShowCategoryModal(true);
  };

  const handleSaveYearPlanPeriod = async (period: string, focus: string) => {
    if (!user) return;

    try {
      const existingPlan = yearPlan.find(p => p.period === period);

      if (existingPlan?.id) {
        const { error } = await supabase
          .from('preaching_year_plan')
          .update({ focus, updated_at: new Date().toISOString() })
          .eq('id', existingPlan.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('preaching_year_plan')
          .insert({
            user_id: user.id,
            period,
            focus,
            status: 'sin_planificar',
          });

        if (error) throw error;
      }

      await loadYearPlan();
    } catch (error) {
      console.error('Error saving year plan period:', error);
      modal.showError('Error al guardar el enfoque');
    }
  };

  const handleDeleteSeries = async (seriesId: string) => {
    modal.showConfirm('¿Estás seguro de que deseas eliminar esta serie?', async () => {
      try {
        const { error } = await supabase
          .from('sermon_series')
          .delete()
          .eq('id', seriesId);

        if (error) throw error;
        await loadMySeries();
      } catch (error) {
        console.error('Error deleting series:', error);
        modal.showError('Error al eliminar la serie');
      }
    });
  };

  const handleGeneratePreview = async (
    topic: string,
    sermonCount: number,
    category?: string,
    subtopic?: string,
    yearPlanId?: string
  ) => {
    if (profile?.plan === 'free' && !profile?.is_admin && profile?.trial_series_used) {
      modal.showError('Ya usaste tu prueba gratuita de Series. Actualiza a Plan Pastor para acceso ilimitado.');
      return;
    }

    setGeneratingPreview(true);
    setError(null);
    setSeriesPreview(null);
    setGeneratedSermons([]);

    try {
      const response = await generateSeriesPreview(topic, sermonCount, category, subtopic);
      setSeriesPreview(response.preview);
      setGeneratedSermons(new Array(response.preview.sermons.length).fill(null));
      setUsageInfo(response.usage);
      setCurrentContext({ category, subtopic, yearPlanId });
      setExpandedSermons(new Set());

      if (profile?.plan === 'free' && !profile?.is_admin && !profile?.trial_series_used && user) {
        await supabase
          .from('profiles')
          .update({ trial_series_used: true })
          .eq('id', user.id);

        sendEnchargeEvent('trial.series_used', user.email || '');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al generar la serie';
      setError(errorMessage);
      console.error('Error generating series preview:', err);
    } finally {
      setGeneratingPreview(false);
    }
  };

  const handleGenerateIndividualSermon = async (index: number) => {
    if (!seriesPreview) return;

    const newGeneratingSermons = new Set(generatingSermons);
    newGeneratingSermons.add(index);
    setGeneratingSermons(newGeneratingSermons);
    setError(null);

    try {
      const sermonPreview = seriesPreview.sermons[index];
      const sermon = await generateIndividualSermon(sermonPreview, {
        series_title: seriesPreview.series_title,
        series_description: seriesPreview.series_description,
        sermon_position: index + 1,
        total_sermons: seriesPreview.sermons.length,
      });

      const newGeneratedSermons = [...generatedSermons];
      newGeneratedSermons[index] = sermon;
      setGeneratedSermons(newGeneratedSermons);

      const newExpanded = new Set(expandedSermons);
      newExpanded.add(index);
      setExpandedSermons(newExpanded);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al generar la predicación';
      setError(errorMessage);
      console.error('Error generating individual sermon:', err);
    } finally {
      const newGeneratingSermons = new Set(generatingSermons);
      newGeneratingSermons.delete(index);
      setGeneratingSermons(newGeneratingSermons);
    }
  };

  const handleGenerateAllSermons = async () => {
    if (!seriesPreview) return;

    setGeneratingAll(true);
    setError(null);

    for (let i = 0; i < seriesPreview.sermons.length; i++) {
      if (!generatedSermons[i]) {
        await handleGenerateIndividualSermon(i);
      }
    }

    setGeneratingAll(false);
  };

  const handleSaveSeries = async () => {
    if (!seriesPreview) return;

    const allGenerated = generatedSermons.every(s => s !== null);
    if (!allGenerated) {
      modal.showError('Por favor genera todas las predicaciones antes de guardar la serie');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const fullSeries = {
        series_title: seriesPreview.series_title,
        series_description: seriesPreview.series_description,
        sermons: generatedSermons as GeneratedSermon[],
      };

      await saveGeneratedSeries(
        fullSeries,
        currentContext.category,
        currentContext.subtopic,
        currentContext.yearPlanId
      );

      modal.showSuccess('Serie guardada exitosamente');
      setShowCustomModal(false);
      setShowCategoryModal(false);
      setSeriesPreview(null);
      setGeneratedSermons([]);
      setCurrentContext({});
      setCustomTopic('');
      await loadMySeries();
      if (currentContext.yearPlanId) {
        await loadYearPlan();
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al guardar la serie';
      setError(errorMessage);
      console.error('Error saving series:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIndividualSermon = async (sermonIndex: number) => {
    if (!seriesPreview || !generatedSermons[sermonIndex]) return;

    const sermon = generatedSermons[sermonIndex];
    if (!sermon) return;

    setSaving(true);
    setError(null);

    try {
      await saveIndividualSermon(sermon, seriesPreview.series_title);
      setShowSuccessModal(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al guardar la predicación';
      setError(errorMessage);
      console.error('Error saving individual sermon:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = () => {
    if (!customTopic.trim()) return;
    handleGeneratePreview(
      customTopic,
      customSermonCount,
      currentContext.category,
      currentContext.subtopic,
      currentContext.yearPlanId
    );
  };

  const toggleSermonExpansion = (index: number) => {
    const newExpanded = new Set(expandedSermons);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedSermons(newExpanded);
  };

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
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Series de Predicaciones</h2>
        <p className="text-gray-600">Planifica series temáticas completas para tu congregación</p>
        {profile?.plan === 'free' && !profile?.is_admin && (
          <div className="mt-3">
            {!profile?.trial_series_used ? (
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

      {/* Sección 1: Mi Año de Predicación */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-lg p-8 mb-8 border-2 border-blue-200">
        <div className="flex items-center space-x-3 mb-6">
          <Calendar className="w-8 h-8 text-blue-600" />
          <h3 className="text-2xl font-bold text-[#1e3a5f]">Mi Año de Predicación</h3>
        </div>
        <p className="text-gray-700 mb-6">
          Planifica estratégicamente los enfoques temáticos de todo tu año ministerial
        </p>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PERIODS.map((period, index) => {
            const planPeriod = yearPlan.find(p => p.period === period.key);
            return (
              <div key={period.key} className="bg-white rounded-xl p-5 shadow-md border-2 border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-lg font-bold text-[#1e3a5f]">{period.label}</span>
                  <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                    planPeriod?.status === 'planificado'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {planPeriod?.status === 'planificado' ? 'Planificado' : 'Sin planificar'}
                  </span>
                </div>
                <div className="mb-3">
                  <span className="text-sm font-semibold text-gray-600 block mb-2">Enfoque:</span>
                  <input
                    type="text"
                    value={planPeriod?.focus || period.defaultFocus}
                    onChange={(e) => {
                      const newPlan = [...yearPlan];
                      const idx = newPlan.findIndex(p => p.period === period.key);
                      if (idx >= 0) {
                        newPlan[idx].focus = e.target.value;
                        setYearPlan(newPlan);
                      }
                    }}
                    onBlur={(e) => handleSaveYearPlanPeriod(period.key, e.target.value)}
                    className="w-full px-3 py-2 text-sm border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                  />
                </div>
                <button
                  onClick={() => {
                    const focus = planPeriod?.focus || period.defaultFocus;
                    if (!focus.trim()) {
                      modal.showError('Por favor ingresa un enfoque para este período');
                      return;
                    }
                    setCustomTopic(focus);
                    setCustomSermonCount(6);
                    setCurrentContext({ yearPlanId: planPeriod?.id || '' });
                    handleGeneratePreview(focus, 6, undefined, undefined, planPeriod?.id || '');
                    setShowCustomModal(true);
                  }}
                  disabled={generatingPreview}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generatingPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Generar Serie</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sección 2: Explorar Categorías */}
      <div className="mb-8">
        <h3 className="text-2xl font-bold text-[#1e3a5f] mb-6">Explorar Categorías</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {categories.map((category) => {
            const isDifficult = category.name === 'Temas Difíciles';

            return (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category)}
                className={`relative bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-all text-left border-2 ${
                  isDifficult
                    ? 'border-red-300 hover:border-red-400'
                    : 'border-gray-200 hover:border-[#d4af38]'
                }`}
              >
                {isDifficult && (
                  <div className="absolute top-3 right-3">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  </div>
                )}
                <div className="text-4xl mb-3">{category.icon}</div>
                <h4 className="text-lg font-bold text-[#1e3a5f] mb-2">{category.name}</h4>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sección 3: Crear Serie Personalizada */}
      <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
        <h3 className="text-2xl font-bold text-[#1e3a5f] mb-4">Crear Serie Personalizada</h3>
        <p className="text-gray-600 mb-6">Genera una serie sobre cualquier tema que necesites predicar</p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
              Tu tema
            </label>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Ej: El fruto del Espíritu, Los nombres de Jesús, etc."
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
              Número de predicaciones
            </label>
            <div className="flex space-x-4">
              {[4, 6, 8].map((num) => (
                <button
                  key={num}
                  onClick={() => setCustomSermonCount(num as 4 | 6 | 8)}
                  className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all ${
                    customSermonCount === num
                      ? 'bg-[#1e3a5f] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {num} predicaciones
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              if (!customTopic.trim()) {
                modal.showError('Por favor ingresa un tema');
                return;
              }
              setShowCustomModal(true);
              handleGeneratePreview(customTopic, customSermonCount);
            }}
            disabled={generatingPreview}
            className="w-full flex items-center justify-center space-x-2 px-6 py-4 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold text-lg shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingPreview ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
            <span>Generar Serie con IA</span>
          </button>

          {profile && usageInfo && (
            <div className="text-center text-sm text-gray-600">
              {profile.plan === 'free' ? (
                <p>Has generado {usageInfo.monthly_series_count} de 1 series este mes</p>
              ) : (
                <p className="text-[#d4af38] font-semibold">Series ilimitadas</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sección 4: Mis Series */}
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h3 className="text-2xl font-bold text-[#1e3a5f] mb-6">Mis Series</h3>

        {mySeries.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">Aún no has creado ninguna serie</p>
            <p className="text-sm text-gray-500">Comienza generando una serie desde las categorías o con un tema personalizado</p>
          </div>
        ) : (
          <div className="space-y-4">
            {mySeries.map((series) => (
              <div
                key={series.id}
                className="flex items-center justify-between p-6 bg-gray-50 rounded-xl border-2 border-gray-200 hover:border-[#d4af38] transition-all"
              >
                <div className="flex-1">
                  <h4 className="text-lg font-bold text-[#1e3a5f] mb-1">{series.title}</h4>
                  <p className="text-sm text-gray-600">
                    {series.sermon_count} predicaciones • Creada el{' '}
                    {new Date(series.created_at).toLocaleDateString('es-ES')}
                  </p>
                  {series.category && (
                    <span className="inline-block mt-2 text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-semibold">
                      {series.category}
                    </span>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => modal.showError('Ver serie en desarrollo')}
                    className="p-3 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d4f7f] transition-all"
                    title="Ver"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => modal.showError('Editar serie en desarrollo')}
                    className="p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all"
                    title="Editar"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => modal.showError('Agregar al calendario en desarrollo')}
                    className="p-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
                    title="Agregar al Calendario"
                  >
                    <Calendar className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDeleteSeries(series.id)}
                    className="p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
                    title="Eliminar"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Categoría */}
      {showCategoryModal && selectedCategory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <span className="text-4xl">{selectedCategory.icon}</span>
                <h3 className="text-2xl font-bold text-[#1e3a5f]">{selectedCategory.name}</h3>
              </div>
              <button
                onClick={() => setShowCategoryModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <span className="text-2xl text-gray-600">×</span>
              </button>
            </div>

            <div className="p-6">
              {selectedCategory.name === 'Temas Difíciles' && (
                <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-lg p-4 flex items-start space-x-3">
                  <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-red-800 mb-1">⚠️ Advertencia Pastoral</h4>
                    <p className="text-sm text-red-700">
                      Estos temas requieren sensibilidad pastoral especial. Considera buscar capacitación adicional antes de predicarlos.
                    </p>
                  </div>
                </div>
              )}

              <div className="prose prose-sm max-w-none mb-6">
                <h4 className="text-lg font-bold text-[#1e3a5f] mb-3">Introducción Pastoral</h4>
                {selectedCategory.description.replace(/\\n/g, '\n').split('\n\n').map((paragraph, idx) => (
                  <p key={idx} className="text-gray-700 mb-3 leading-relaxed">{paragraph}</p>
                ))}
              </div>

              <div>
                <h4 className="text-lg font-bold text-[#1e3a5f] mb-4">Subtemas disponibles</h4>
                <div className="space-y-3">
                  {selectedCategory.subtopics.map((subtopic, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border-2 border-gray-200 hover:border-[#d4af38] transition-all"
                    >
                      <span className="font-semibold text-gray-800">{subtopic}</span>
                      <button
                        onClick={() => {
                          setCustomTopic(subtopic);
                          setCustomSermonCount(4);
                          setShowCustomModal(true);
                          handleGeneratePreview(subtopic, 4, selectedCategory.name, subtopic);
                        }}
                        disabled={generatingPreview}
                        className="flex items-center space-x-2 px-4 py-2 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {generatingPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        <span>Generar Serie</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Serie Personalizada con Preview */}
      {showCustomModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8 max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-gray-200 z-10">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-2xl font-bold text-[#1e3a5f]">
                  {generatingPreview ? 'Generando Vista Previa...' : seriesPreview ? 'Vista Previa de la Serie' : 'Serie Personalizada'}
                </h3>
                <button
                  onClick={() => {
                    setShowCustomModal(false);
                    setSeriesPreview(null);
                    setGeneratedSermons([]);
                    setError(null);
                    setCustomTopic('');
                    setCurrentContext({});
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <span className="text-2xl text-gray-600">×</span>
                </button>
              </div>
              {usageInfo && profile?.plan === 'free' && (
                <p className="text-sm text-gray-600">
                  Has generado {usageInfo.monthly_series_count} de 1 series este mes
                </p>
              )}
            </div>

            <div className="p-6">
              {generatingPreview && (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="w-12 h-12 text-[#d4af38] animate-spin mb-4" />
                  <p className="text-lg text-gray-700 font-semibold mb-2">Generando vista previa...</p>
                  <p className="text-sm text-gray-600">Esto tomará solo unos segundos</p>
                </div>
              )}

              {error && !generatingPreview && (
                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 mb-4">
                  <p className="text-red-800 font-semibold mb-1">Error</p>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}

              {seriesPreview && !generatingPreview && (
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200">
                    <h4 className="text-2xl font-bold text-[#1e3a5f] mb-3">{seriesPreview.series_title}</h4>
                    <p className="text-gray-700 leading-relaxed">{seriesPreview.series_description}</p>
                  </div>

                  {generatingAll && (
                    <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                        <div>
                          <p className="text-blue-800 font-semibold">Generando predicaciones completas...</p>
                          <p className="text-sm text-blue-600">
                            Generando sermón {generatedSermons.filter(s => s !== null).length + 1} de {seriesPreview.sermons.length}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <h5 className="text-lg font-bold text-[#1e3a5f]">Predicaciones ({seriesPreview.sermons.length})</h5>
                    {!generatingAll && generatedSermons.some(s => s === null) && (
                      <button
                        onClick={handleGenerateAllSermons}
                        disabled={generatingSermons.size > 0}
                        className="flex items-center space-x-2 px-4 py-2 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Sparkles className="w-5 h-5" />
                        <span>Generar Todos los Sermones</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {seriesPreview.sermons.map((sermonPreview, index) => {
                      const generatedSermon = generatedSermons[index];
                      const isGenerating = generatingSermons.has(index);
                      const isExpanded = expandedSermons.has(index);
                      return (
                        <div key={index} className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden hover:border-[#d4af38] transition-all">
                          <div className="p-5">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <span className="flex items-center justify-center w-8 h-8 bg-[#1e3a5f] text-white rounded-full font-bold text-sm">
                                  {index + 1}
                                </span>
                                <div>
                                  <h6 className="text-lg font-bold text-[#1e3a5f]">{sermonPreview.title}</h6>
                                  <p className="text-sm text-gray-600">{sermonPreview.bible_reference}</p>
                                </div>
                              </div>
                              {generatedSermon && (
                                <button
                                  onClick={() => toggleSermonExpansion(index)}
                                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                  {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                                </button>
                              )}
                            </div>

                            <p className="text-sm text-gray-700 mb-4 leading-relaxed">{sermonPreview.brief_description}</p>

                            {!generatedSermon && !isGenerating && (
                              <button
                                onClick={() => handleGenerateIndividualSermon(index)}
                                disabled={generatingAll || generatingSermons.size > 0}
                                className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Sparkles className="w-4 h-4" />
                                <span>Generar este sermón</span>
                              </button>
                            )}

                            {isGenerating && (
                              <div className="flex items-center justify-center space-x-2 py-2">
                                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                                <span className="text-blue-600 font-semibold">Generando sermón...</span>
                              </div>
                            )}

                            {generatedSermon && !isGenerating && (
                              <div className="space-y-3">
                                <div className="flex items-center space-x-2 text-green-600">
                                  <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
                                    <span className="text-green-600 text-xs font-bold">✓</span>
                                  </div>
                                  <span className="text-sm font-semibold">Sermón completo generado</span>
                                </div>
                              </div>
                            )}
                          </div>

                          {generatedSermon && isExpanded && (
                            <div className="px-5 pb-5 space-y-6 border-t border-gray-200 pt-5">
                              {generatedSermon.main_text && (
                                <div className="bg-blue-50 rounded-lg p-4">
                                  <h6 className="font-bold text-[#1e3a5f] mb-2 flex items-center">
                                    <BookOpen className="w-4 h-4 mr-2" />
                                    Texto Bíblico Completo
                                  </h6>
                                  <p className="text-sm font-semibold text-[#d4af38] mb-2">{generatedSermon.main_text_reference}</p>
                                  <p className="text-gray-800 italic leading-relaxed">{generatedSermon.main_text}</p>
                                </div>
                              )}

                              {generatedSermon.points && generatedSermon.points.length > 0 && (
                                <div>
                                  <h6 className="font-bold text-[#1e3a5f] mb-3">Desarrollo de la Predicación</h6>
                                  <div className="space-y-4">
                                    {generatedSermon.points.map((point, idx) => (
                                      <div key={idx} className="bg-gray-50 rounded-lg p-4">
                                        <h6 className="font-bold text-[#d4af38] mb-2">
                                          {idx + 1}. {point.title}
                                        </h6>
                                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{point.content}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {generatedSermon.application && (
                                <div className="bg-yellow-50 rounded-lg p-4">
                                  <h6 className="font-bold text-[#1e3a5f] mb-3">Aplicación Práctica</h6>
                                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{generatedSermon.application}</p>
                                </div>
                              )}

                              {generatedSermon.conclusion && (
                                <div className="bg-blue-50 rounded-lg p-4">
                                  <h6 className="font-bold text-[#1e3a5f] mb-3">Conclusión</h6>
                                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{generatedSermon.conclusion}</p>
                                </div>
                              )}

                              <div className="pt-4 border-t border-gray-200">
                                <button
                                  onClick={() => handleSaveIndividualSermon(index)}
                                  disabled={saving}
                                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                                  <span>Guardar esta predicación completa</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {seriesPreview && !generatingPreview && (
              <div className="sticky bottom-0 bg-white p-6 border-t border-gray-200 flex space-x-3">
                <button
                  onClick={handleRegenerate}
                  disabled={generatingPreview || generatingAll || saving}
                  className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gray-200 text-[#1e3a5f] rounded-lg hover:bg-gray-300 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>Regenerar Vista Previa</span>
                </button>
                <button
                  onClick={handleSaveSeries}
                  disabled={saving || generatingAll || generatedSermons.some(s => s === null)}
                  className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  <span>Guardar Serie</span>
                </button>
                <button
                  onClick={() => {
                    setShowCustomModal(false);
                    setSeriesPreview(null);
                    setGeneratedSermons([]);
                    setError(null);
                    setCurrentContext({});
                  }}
                  disabled={saving || generatingAll}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cerrar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-[#1e3a5f]">
                ¡Predicación guardada exitosamente!
              </h3>
              <p className="text-gray-600">
                Puedes encontrarla en "Mis Predicaciones"
              </p>
              <button
                onClick={() => setShowSuccessModal(false)}
                className="w-full px-6 py-3 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold text-lg shadow-md hover:shadow-lg mt-4"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
