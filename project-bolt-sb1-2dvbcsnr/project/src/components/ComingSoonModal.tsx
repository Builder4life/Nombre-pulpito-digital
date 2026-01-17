import { useState } from 'react';
import { X, Rocket } from 'lucide-react';

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ComingSoonModal({ isOpen, onClose }: ComingSoonModalProps) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) return;

    setSubmitted(true);
    setTimeout(() => {
      onClose();
      setEmail('');
      setSubmitted(false);
    }, 2000);
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-[#d4af38] to-[#c19d2f] rounded-full flex items-center justify-center mb-6">
            <Rocket className="w-10 h-10 text-white" />
          </div>

          <h2 className="text-2xl font-bold text-[#1e3a5f] mb-3">
            ¡Próximamente!
          </h2>

          {!submitted ? (
            <>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Estamos trabajando en esta funcionalidad. Déjanos tu email y te avisamos cuando esté lista.
              </p>

              <form onSubmit={handleSubmit} className="w-full space-y-4">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                />

                <button
                  type="submit"
                  className="w-full bg-[#d4af38] text-white px-6 py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg"
                >
                  Avisarme
                </button>
              </form>
            </>
          ) : (
            <div className="py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-green-600 font-semibold">¡Gracias! Te avisaremos pronto.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
