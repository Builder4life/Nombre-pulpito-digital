import { Link } from 'react-router-dom';
import { Lock, Sparkles } from 'lucide-react';

export default function SeriesLockedScreen() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl shadow-2xl p-12 border-2 border-blue-200">
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mb-6 shadow-lg">
            <Lock className="w-10 h-10 text-white" />
          </div>

          <h2 className="text-4xl font-bold text-[#1e3a5f] mb-4 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-[#d4af38]" />
            Generador de Series
            <Sparkles className="w-8 h-8 text-[#d4af38]" />
          </h2>

          <div className="max-w-2xl mb-8">
            <p className="text-lg text-gray-700 leading-relaxed mb-4">
              El Generador de Series te permite crear series completas de predicaciones con un clic, planificar tu año de predicación y acceder a 14 categorías temáticas.
            </p>
            <p className="text-xl font-semibold text-[#1e3a5f]">
              Esta función está disponible en el Plan Pastor.
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 mb-8 shadow-md border-2 border-gray-200 max-w-xl w-full">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-3">
              Con el Plan Pastor tendrás acceso a:
            </h3>
            <ul className="text-left space-y-2 text-gray-700">
              <li className="flex items-start">
                <span className="text-green-600 mr-2">✓</span>
                <span>14 categorías temáticas predefinidas</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-600 mr-2">✓</span>
                <span>Planificador anual de predicaciones</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-600 mr-2">✓</span>
                <span>Generador de series personalizadas con IA</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-600 mr-2">✓</span>
                <span>Series completas de 4, 6 u 8 predicaciones</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-600 mr-2">✓</span>
                <span>Herramientas de bienestar pastoral</span>
              </li>
            </ul>
          </div>

          <Link
            to="/dashboard/plan"
            className="inline-flex items-center space-x-3 px-8 py-4 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-bold text-xl shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <Sparkles className="w-6 h-6" />
            <span>Ver Plan Pastor</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
