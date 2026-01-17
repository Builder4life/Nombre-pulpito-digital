import { createContext, useContext, useState, ReactNode } from 'react';
import { CheckCircle, AlertCircle, AlertTriangle, X } from 'lucide-react';

interface ModalContextType {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showConfirm: (message: string, onConfirm: () => void) => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within ModalProvider');
  }
  return context;
}

interface ModalState {
  isOpen: boolean;
  type: 'success' | 'error' | 'confirm';
  message: string;
  onConfirm?: () => void;
}

export function ModalProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalState>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const closeModal = () => {
    setModal(prev => ({ ...prev, isOpen: false }));
  };

  const showSuccess = (message: string) => {
    setModal({
      isOpen: true,
      type: 'success',
      message,
    });
  };

  const showError = (message: string) => {
    setModal({
      isOpen: true,
      type: 'error',
      message,
    });
  };

  const showConfirm = (message: string, onConfirm: () => void) => {
    setModal({
      isOpen: true,
      type: 'confirm',
      message,
      onConfirm,
    });
  };

  const handleConfirm = () => {
    if (modal.onConfirm) {
      modal.onConfirm();
    }
    closeModal();
  };

  if (!modal.isOpen) {
    return (
      <ModalContext.Provider value={{ showSuccess, showError, showConfirm }}>
        {children}
      </ModalContext.Provider>
    );
  }

  const icons = {
    success: <CheckCircle className="w-16 h-16 text-green-500" />,
    error: <AlertCircle className="w-16 h-16 text-red-500" />,
    confirm: <AlertTriangle className="w-16 h-16 text-[#d4af38]" />,
  };

  const titles = {
    success: '¡Éxito!',
    error: 'Error',
    confirm: 'Confirmar acción',
  };

  return (
    <ModalContext.Provider value={{ showSuccess, showError, showConfirm }}>
      {children}

      <div
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in"
        onClick={closeModal}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={closeModal}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="mb-6">{icons[modal.type]}</div>

            <h2 className="text-2xl font-bold text-[#1e3a5f] mb-3">
              {titles[modal.type]}
            </h2>

            <p className="text-gray-600 mb-8 leading-relaxed">
              {modal.message}
            </p>

            {modal.type === 'confirm' ? (
              <div className="flex space-x-3 w-full">
                <button
                  onClick={closeModal}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition-all font-semibold"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 bg-[#d4af38] text-white py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg"
                >
                  Confirmar
                </button>
              </div>
            ) : (
              <button
                onClick={closeModal}
                className="w-full bg-[#d4af38] text-white py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg"
              >
                Aceptar
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalContext.Provider>
  );
}
