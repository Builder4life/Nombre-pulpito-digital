import { Link } from 'react-router-dom';
import { Crown, X } from 'lucide-react';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
}

export default function UpgradeModal({
  isOpen,
  onClose,
  title = "Función Premium",
  message = "Esta función está disponible en el Plan Pastor. Mejora tu plan para desbloquear todas las herramientas."
}: UpgradeModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mb-4">
            <Crown className="w-8 h-8 text-white" />
          </div>

          <h2 className="text-2xl font-bold mb-3" style={{ color: '#1e3a5f' }}>
            {title}
          </h2>

          <p className="text-gray-600 mb-6 leading-relaxed">
            {message}
          </p>

          <div className="flex gap-3 w-full">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>

            <Link
              to="/dashboard/plan"
              className="flex-1 px-4 py-2.5 text-white rounded-lg font-semibold hover:opacity-90 transition-opacity text-center"
              style={{ backgroundColor: '#d4af38' }}
              onClick={onClose}
            >
              Ver Planes
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
