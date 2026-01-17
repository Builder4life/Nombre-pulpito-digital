import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { generateSermon } from '../services/aiService';
import UpgradeModal from '../components/UpgradeModal';
import { useUpgradeModal } from '../hooks/useUpgradeModal';
import { sendEnchargeEvent } from '../utils/encharge';
import { useModal } from '../contexts/ModalContext';

export default function NuevoSermon() {
  const [theme, setTheme] = useState('');
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sermon, setSermon] = useState({
    title: '',
    introduction: '',
    points: [
      { title: '', content: '' },
      { title: '', content: '' },
      { title: '', content: '' },
    ],
    conclusion: '',
    application: '',
  });
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { showUpgradeModal, openUpgradeModal, closeUpgradeModal } = useUpgradeModal();
  const modal = useModal();

  const handleGenerate = async () => {
    if (!theme.trim()) return;

    if (profile?.plan === 'free' && !profile?.is_admin && (profile?.monthly_sermons_count || 0) >= 3) {
      if (user?.email) {
        sendEnchargeEvent('limit.predicaciones_reached', user.email, {
          count: profile?.monthly_sermons_count || 0,
        });
      }
      openUpgradeModal();
      return;
    }

    setLoading(true);

    try {
      const generatedSermon = await generateSermon(theme);

      setSermon({
        title: generatedSermon.title,
        introduction: generatedSermon.introduction,
        points: generatedSermon.points,
        conclusion: generatedSermon.conclusion,
        application: generatedSermon.application,
      });

      setGenerated(true);
    } catch (error) {
      console.error('Error generating sermon:', error);
      modal.showError(error instanceof Error ? error.message : 'Error al generar el sermón. Por favor intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);

    try {
      const { error } = await supabase.from('sermons').insert([
        {
          user_id: user.id,
          title: sermon.title,
          theme: theme,
          content: sermon,
        },
      ]);

      if (error) throw error;

      await supabase
        .from('profiles')
        .update({
          sermons_this_month: (profile?.sermons_this_month || 0) + 1,
          monthly_sermons_count: (profile?.monthly_sermons_count || 0) + 1
        })
        .eq('id', user.id);

      if (user.email) {
        sendEnchargeEvent('sermon.created', user.email, {
          title: sermon.title,
          theme: theme,
        });
      }

      modal.showSuccess('Predicación guardada exitosamente');
      setTimeout(() => navigate('/dashboard/sermones'), 1500);
    } catch (error) {
      console.error('Error saving sermon:', error);
      modal.showError('Error al guardar la predicación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">
          ¿Sobre qué predicarás?
        </h2>
        <p className="text-gray-600">
          Escribe tu texto bíblico, tema o idea principal
        </p>
        {profile?.plan === 'free' && !profile?.is_admin && (
          <div className="mt-3 inline-block bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
            <p className="text-sm text-blue-800 font-medium">
              📊 Has usado {profile?.monthly_sermons_count || 0} de 3 predicaciones este mes
            </p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
        <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
          Tema o Texto Bíblico
        </label>
        <textarea
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          disabled={generated}
          placeholder="Ejemplo: Juan 3:16 - El amor de Dios por el mundo&#10;o&#10;La importancia de la oración en la vida del creyente"
          className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
        />
        {!generated && (
          <>
            {profile?.plan === 'free' && !profile?.is_admin && (profile?.monthly_sermons_count || 0) >= 3 ? (
              <div className="mt-4 bg-red-50 border-2 border-red-200 rounded-lg p-4">
                <p className="text-red-800 font-semibold mb-2">
                  🔒 Llegaste al límite de 3 predicaciones este mes
                </p>
                <p className="text-red-700 text-sm mb-4">
                  Actualiza a Pastor para predicaciones ilimitadas, o espera hasta el próximo mes
                </p>
                <button
                  onClick={() => navigate('/dashboard/plan')}
                  className="w-full bg-[#d4af38] text-white px-6 py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold"
                >
                  Ver Plan Pastor
                </button>
              </div>
            ) : (
              <button
                onClick={handleGenerate}
                disabled={loading || !theme.trim()}
                className="mt-4 bg-[#d4af38] text-white px-8 py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-5 h-5" />
                <span>{loading ? 'Generando...' : 'Generar Bosquejo con IA'}</span>
              </button>
            )}
          </>
        )}
      </div>

      {generated && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
              Título de la Predicación
            </label>
            <input
              type="text"
              value={sermon.title}
              onChange={(e) => setSermon({ ...sermon, title: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
            />
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8">
            <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
              Introducción
            </label>
            <textarea
              value={sermon.introduction}
              onChange={(e) => setSermon({ ...sermon, introduction: e.target.value })}
              className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
            />
          </div>

          {sermon.points.map((point, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-lg p-8">
              <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
                Punto {index + 1}
              </label>
              <input
                type="text"
                value={point.title}
                onChange={(e) => {
                  const newPoints = [...sermon.points];
                  newPoints[index].title = e.target.value;
                  setSermon({ ...sermon, points: newPoints });
                }}
                placeholder="Título del punto"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none mb-4"
              />
              <textarea
                value={point.content}
                onChange={(e) => {
                  const newPoints = [...sermon.points];
                  newPoints[index].content = e.target.value;
                  setSermon({ ...sermon, points: newPoints });
                }}
                placeholder="Desarrollo del punto"
                className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
              />
            </div>
          ))}

          <div className="bg-white rounded-2xl shadow-lg p-8">
            <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
              Conclusión
            </label>
            <textarea
              value={sermon.conclusion}
              onChange={(e) => setSermon({ ...sermon, conclusion: e.target.value })}
              className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
            />
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8">
            <label className="block text-lg font-semibold text-[#1e3a5f] mb-4">
              Aplicación Práctica
            </label>
            <textarea
              value={sermon.application}
              onChange={(e) => setSermon({ ...sermon, application: e.target.value })}
              className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
            />
          </div>

          <div className="flex space-x-4">
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 bg-[#1e3a5f] text-white px-8 py-4 rounded-lg hover:bg-[#2d4f7f] transition-all font-semibold shadow-md hover:shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              <span>{loading ? 'Guardando...' : 'Guardar Predicación'}</span>
            </button>
            <button
              onClick={() => {
                setGenerated(false);
                setTheme('');
              }}
              className="bg-gray-200 text-[#1e3a5f] px-8 py-4 rounded-lg hover:bg-gray-300 transition-all font-semibold"
            >
              Empezar de Nuevo
            </button>
          </div>
        </div>
      )}

      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={closeUpgradeModal}
        message="Has alcanzado el límite de 3 predicaciones por mes en el plan gratuito. Mejora tu plan para continuar."
      />
    </div>
  );
}
