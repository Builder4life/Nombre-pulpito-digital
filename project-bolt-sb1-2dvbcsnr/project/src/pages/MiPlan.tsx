import { useState } from 'react';
import { Check, X, Crown } from 'lucide-react';
import { useAuth } from '../lib/auth';
import ComingSoonModal from '../components/ComingSoonModal';

export default function MiPlan() {
  const { profile } = useAuth();
  const [showComingSoon, setShowComingSoon] = useState(false);

  const freeFeatures = [
    { text: '3 predicaciones por mes', included: true },
    { text: '3 contenidos para redes por mes', included: true },
    { text: '1 prueba de Exégeta Bíblico', included: true },
    { text: '1 prueba de Generador de Series', included: true },
    { text: '1 prueba de Frases para Redes', included: true },
    { text: '1 prueba de Plantillas Visuales', included: true },
    { text: 'Calendario (solo ver)', included: true },
    { text: '3 categorías básicas', included: true },
    { text: 'Mi Bienestar', included: false },
    { text: 'Temas Difíciles', included: false },
    { text: '11 categorías premium', included: false },
  ];

  const pastorFeatures = [
    { text: 'Predicaciones ilimitadas', included: true },
    { text: 'Contenido para redes ilimitado', included: true },
    { text: 'Exégeta Bíblico ilimitado', included: true },
    { text: 'Generador de Series ilimitado', included: true },
    { text: 'Frases para Redes ilimitado', included: true },
    { text: 'Plantillas Visuales ilimitadas', included: true },
    { text: 'Calendario completo', included: true },
    { text: '14 categorías completas', included: true },
    { text: 'Mi Bienestar', included: true },
    { text: 'Temas Difíciles', included: true },
    { text: 'Soporte prioritario', included: true },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Mi Plan</h2>
        <p className="text-gray-600">
          Elige el plan que mejor se adapte a tu ministerio
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-[#1e3a5f] mb-2">
              Plan Actual: <span className="capitalize">{profile?.plan === 'free' ? 'Gratis' : 'Pastor'}</span>
            </h3>
            <p className="text-gray-600">
              {profile?.plan === 'free'
                ? 'Prueba cada herramienta una vez, 3 predicaciones y 3 contenidos al mes'
                : 'Acceso ilimitado a todas las herramientas'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold text-[#1e3a5f]">
              {profile?.plan === 'free' ? '$0' : '$14.99'}
            </p>
            <p className="text-gray-600">/mes</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all p-8 border-2 border-gray-200">
          <div className="mb-6">
            <h4 className="text-2xl font-bold text-[#1e3a5f] mb-2">Plan Gratis</h4>
            <div className="mb-4">
              <span className="text-5xl font-bold text-[#1e3a5f]">$0</span>
              <span className="text-gray-600 text-lg">/mes</span>
            </div>
          </div>

          <ul className="space-y-3 mb-8">
            {freeFeatures.map((feature, index) => (
              <li key={index} className="flex items-start">
                {feature.included ? (
                  <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                ) : (
                  <X className="w-5 h-5 text-red-400 mr-3 mt-0.5 flex-shrink-0" />
                )}
                <span className={feature.included ? 'text-gray-700' : 'text-gray-400'}>
                  {feature.text}
                </span>
              </li>
            ))}
          </ul>

          <button
            disabled
            className="w-full bg-gray-200 text-gray-600 py-3 rounded-lg font-semibold cursor-not-allowed"
          >
            {profile?.plan === 'free' ? 'Plan Actual' : 'No Disponible'}
          </button>
        </div>

        <div className="relative bg-white rounded-xl shadow-lg hover:shadow-xl transition-all p-8 border-2 border-[#d4af38]">
          <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-[#d4af38] text-white px-6 py-2 rounded-full text-sm font-bold flex items-center space-x-2">
            <Crown className="w-4 h-4" />
            <span>Más Popular</span>
          </div>

          <div className="mb-6">
            <h4 className="text-2xl font-bold text-[#1e3a5f] mb-2">Plan Pastor</h4>
            <div className="mb-4">
              <span className="text-5xl font-bold text-[#1e3a5f]">$14.99</span>
              <span className="text-gray-600 text-lg">/mes</span>
            </div>
          </div>

          <ul className="space-y-3 mb-8">
            {pastorFeatures.map((feature, index) => (
              <li key={index} className="flex items-start">
                <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">{feature.text}</span>
              </li>
            ))}
          </ul>

          {profile?.plan === 'pastor' ? (
            <button
              disabled
              className="w-full bg-gray-200 text-gray-600 py-3 rounded-lg font-semibold cursor-not-allowed"
            >
              Plan Actual
            </button>
          ) : (
            <button
              onClick={() => setShowComingSoon(true)}
              className="w-full bg-[#d4af38] text-white py-3 rounded-lg font-semibold transition-all shadow-md hover:shadow-lg hover:bg-[#c19d2f]"
            >
              Actualizar a Pastor
            </button>
          )}
        </div>
      </div>

      <ComingSoonModal
        isOpen={showComingSoon}
        onClose={() => setShowComingSoon(false)}
      />
    </div>
  );
}
