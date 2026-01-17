import { Link } from 'react-router-dom';
import { PlusCircle, Sparkles, FileText, TrendingUp } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function Dashboard() {
  const { profile } = useAuth();

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Panel Principal</h2>
        <p className="text-gray-600">Comienza a crear contenido poderoso para tu ministerio</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Link
          to="/dashboard/sermon/nuevo"
          className="group bg-gradient-to-br from-[#1e3a5f] to-[#2d4f7f] p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1"
        >
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-14 h-14 bg-[#d4af38] rounded-xl flex items-center justify-center">
              <PlusCircle className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white">Crear Nueva Predicación</h3>
          </div>
          <p className="text-gray-200 leading-relaxed">
            Comienza con un texto bíblico o tema y deja que la IA te ayude a crear
            un bosquejo estructurado y poderoso.
          </p>
        </Link>

        <Link
          to="/dashboard/contenido"
          className="group bg-gradient-to-br from-[#d4af38] to-[#c19d2f] p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1"
        >
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-[#d4af38]" />
            </div>
            <h3 className="text-2xl font-bold text-white">Generar Contenido</h3>
          </div>
          <p className="text-gray-50 leading-relaxed">
            Convierte tus sermones en posts, reels y carruseles listos para
            compartir en redes sociales.
          </p>
        </Link>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-md border-2 border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-lg font-semibold text-[#1e3a5f]">Predicaciones este mes</h4>
            <FileText className="w-6 h-6 text-[#d4af38]" />
          </div>
          <p className="text-4xl font-bold text-[#1e3a5f]">
            {profile?.monthly_sermons_count || 0}
          </p>
          <p className="text-sm text-gray-600 mt-2">
            {profile?.plan === 'free' ? `de 3 disponibles` : 'Ilimitadas'}
          </p>
          {profile?.plan === 'free' && !profile?.is_admin && (profile?.monthly_sermons_count || 0) >= 3 && (
            <Link
              to="/dashboard/plan"
              className="block mt-3 text-center bg-[#d4af38] text-white px-4 py-2 rounded-lg hover:bg-[#c19d2f] transition-all text-sm font-semibold"
            >
              Mejorar Plan →
            </Link>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md border-2 border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-lg font-semibold text-[#1e3a5f]">Contenido generado</h4>
            <Sparkles className="w-6 h-6 text-[#d4af38]" />
          </div>
          <p className="text-4xl font-bold text-[#1e3a5f]">
            {profile?.monthly_content_count || 0}
          </p>
          <p className="text-sm text-gray-600 mt-2">
            {profile?.plan === 'free' ? `de 3 disponibles` : 'Ilimitado'}
          </p>
          {profile?.plan === 'free' && !profile?.is_admin && (profile?.monthly_content_count || 0) >= 3 && (
            <Link
              to="/dashboard/plan"
              className="block mt-3 text-center bg-[#d4af38] text-white px-4 py-2 rounded-lg hover:bg-[#c19d2f] transition-all text-sm font-semibold"
            >
              Mejorar Plan →
            </Link>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md border-2 border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-lg font-semibold text-[#1e3a5f]">Plan Actual</h4>
            <TrendingUp className="w-6 h-6 text-[#d4af38]" />
          </div>
          <p className="text-4xl font-bold text-[#1e3a5f] capitalize">
            {profile?.plan === 'free' ? 'Gratis' : 'Pastor'}
          </p>
          {profile?.plan === 'free' && !profile?.is_admin && (
            <Link to="/dashboard/plan" className="text-sm text-[#d4af38] hover:text-[#c19d2f] mt-2 inline-block font-semibold">
              Mejorar plan →
            </Link>
          )}
        </div>
      </div>

      <div className="mt-8 bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] p-8 rounded-2xl shadow-lg">
        <h3 className="text-2xl font-bold text-white mb-3">
          ¿Necesitas ayuda para comenzar?
        </h3>
        <p className="text-gray-200 mb-6 leading-relaxed">
          Explora nuestros tutoriales y recursos para sacar el máximo provecho de Púlpito Digital.
        </p>
        <div className="flex flex-wrap gap-4">
          <button className="bg-[#d4af38] text-white px-6 py-3 rounded-lg hover:bg-[#c19d2f] transition-colors font-semibold">
            Ver Tutoriales
          </button>
          <button className="bg-white/10 text-white border-2 border-white px-6 py-3 rounded-lg hover:bg-white/20 transition-colors font-semibold">
            Contactar Soporte
          </button>
        </div>
      </div>
    </div>
  );
}
