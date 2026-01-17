import { useEffect, useState } from 'react';
import { Heart, Activity, Users, ExternalLink } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import UpgradeModal from '../components/UpgradeModal';
import { useUpgradeModal } from '../hooks/useUpgradeModal';

type WellnessReminder = {
  id: string;
  user_id: string;
  last_diagnostic_date: string | null;
  last_marriage_eval_date: string | null;
  reminder_enabled: boolean;
  created_at: string;
};

export default function Bienestar() {
  const [wellnessData, setWellnessData] = useState<WellnessReminder | null>(null);
  const { user, profile } = useAuth();
  const { showUpgradeModal, openUpgradeModal, closeUpgradeModal } = useUpgradeModal();

  useEffect(() => {
    if (user) {
      loadWellnessData();
    }
  }, [user]);

  const loadWellnessData = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('wellness_reminders')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setWellnessData(data);
      } else {
        const { data: newData, error: insertError } = await supabase
          .from('wellness_reminders')
          .insert({
            user_id: user.id,
            reminder_enabled: true,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        setWellnessData(newData);
      }
    } catch (error) {
      console.error('Error loading wellness data:', error);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleStartDiagnostic = async () => {
    if (profile?.plan === 'free' && !profile?.is_admin) {
      openUpgradeModal();
      return;
    }

    window.open('https://bienestar-pastoral.netlify.app/', '_blank');

    if (user && wellnessData) {
      try {
        const { error } = await supabase
          .from('wellness_reminders')
          .update({ last_diagnostic_date: new Date().toISOString() })
          .eq('id', wellnessData.id);

        if (error) throw error;
        await loadWellnessData();
      } catch (error) {
        console.error('Error updating diagnostic date:', error);
      }
    }
  };

  const handleStartMarriage = async () => {
    if (profile?.plan === 'free' && !profile?.is_admin) {
      openUpgradeModal();
      return;
    }

    window.open('https://evaluacion-matrimonio.netlify.app/', '_blank');

    if (user && wellnessData) {
      try {
        const { error } = await supabase
          .from('wellness_reminders')
          .update({ last_marriage_eval_date: new Date().toISOString() })
          .eq('id', wellnessData.id);

        if (error) throw error;
        await loadWellnessData();
      } catch (error) {
        console.error('Error updating marriage eval date:', error);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-3">
          <Heart className="w-10 h-10 text-red-500" />
          <h2 className="text-3xl font-bold text-[#1e3a5f]">MI BIENESTAR</h2>
        </div>
        <p className="text-gray-600 text-lg">
          Cuida de ti para poder cuidar de otros.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Tarjeta 1: Diagnóstico Pastoral */}
        <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-gray-200 hover:border-[#d4af38] transition-all">
          <div className="flex items-center justify-center w-16 h-16 bg-blue-100 rounded-2xl mb-6 mx-auto">
            <Activity className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-2xl font-bold text-[#1e3a5f] text-center mb-3">
            Diagnóstico de Bienestar Pastoral
          </h3>
          <p className="text-gray-600 text-center mb-6 leading-relaxed">
            Evalúa tu estado emocional, espiritual y físico con esta herramienta.
          </p>
          {wellnessData?.last_diagnostic_date && (
            <p className="text-sm text-gray-500 text-center mb-4">
              Último diagnóstico: {formatDate(wellnessData.last_diagnostic_date)}
            </p>
          )}
          <button
            onClick={handleStartDiagnostic}
            className="w-full bg-[#d4af38] text-white px-6 py-4 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold text-lg shadow-md hover:shadow-lg flex items-center justify-center space-x-2"
          >
            <span>Abrir Diagnóstico</span>
            <ExternalLink className="w-5 h-5" />
          </button>
          <p className="text-xs text-gray-500 text-center mt-2">
            Se abrirá en una nueva pestaña
          </p>
        </div>

        {/* Tarjeta 2: Evaluación Matrimonial */}
        <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-gray-200 hover:border-[#d4af38] transition-all">
          <div className="flex items-center justify-center w-16 h-16 bg-pink-100 rounded-2xl mb-6 mx-auto">
            <Users className="w-8 h-8 text-pink-600" />
          </div>
          <h3 className="text-2xl font-bold text-[#1e3a5f] text-center mb-3">
            Evaluación Matrimonial
          </h3>
          <p className="text-gray-600 text-center mb-6 leading-relaxed">
            Evalúa la salud de tu relación matrimonial.
          </p>
          {wellnessData?.last_marriage_eval_date && (
            <p className="text-sm text-gray-500 text-center mb-4">
              Última evaluación: {formatDate(wellnessData.last_marriage_eval_date)}
            </p>
          )}
          <button
            onClick={handleStartMarriage}
            className="w-full bg-[#d4af38] text-white px-6 py-4 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold text-lg shadow-md hover:shadow-lg flex items-center justify-center space-x-2"
          >
            <span>Abrir Evaluación</span>
            <ExternalLink className="w-5 h-5" />
          </button>
          <p className="text-xs text-gray-500 text-center mt-2">
            Se abrirá en una nueva pestaña
          </p>
        </div>
      </div>

      {/* Sección de Recordatorios */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl shadow-lg p-8 border-2 border-blue-200">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-2xl">💡</span>
            </div>
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#1e3a5f] mb-2">Recordatorio</h3>
            <p className="text-gray-700 leading-relaxed">
              Cuidar de ti mismo no es opcional, es esencial para un ministerio saludable.
            </p>
          </div>
        </div>
      </div>

      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={closeUpgradeModal}
      />
    </div>
  );
}
