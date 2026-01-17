import { useState } from 'react';
import { X, Edit2, Save, XCircle, BookOpen, List, Search, Cross, Lightbulb, Target, ChevronDown, ChevronUp, Copy, Printer, Quote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Sermon, supabase } from '../lib/supabase';
import { useModal } from '../contexts/ModalContext';

type ViewSermonModalProps = {
  sermon: Sermon | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
};

type SectionKey = 'bibleText' | 'context' | 'points' | 'covenant' | 'application' | 'conclusion';

export default function ViewSermonModal({ sermon, isOpen, onClose, onUpdate }: ViewSermonModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedSermon, setEditedSermon] = useState<Sermon | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<SectionKey>>(
    new Set(['bibleText', 'context', 'points', 'covenant', 'application', 'conclusion'])
  );
  const modal = useModal();

  if (!isOpen || !sermon) return null;

  const currentSermon = editedSermon || sermon;

  const toggleSection = (section: SectionKey) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const handleCopyToClipboard = () => {
    const text = `${currentSermon.title}\n\n${currentSermon.theme}\n\n${JSON.stringify(currentSermon.content, null, 2)}`;
    navigator.clipboard.writeText(text);
    modal.showSuccess('Contenido copiado al portapapeles');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEdit = () => {
    setEditedSermon({ ...sermon });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setEditedSermon(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!editedSermon) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('sermons')
        .update({
          title: editedSermon.title,
          theme: editedSermon.theme,
          content: editedSermon.content,
        })
        .eq('id', editedSermon.id);

      if (error) throw error;

      setIsEditing(false);
      setEditedSermon(null);
      onUpdate();
      modal.showSuccess('Predicación actualizada exitosamente');
    } catch (error) {
      console.error('Error updating sermon:', error);
      modal.showError('Error al actualizar la predicación');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (isEditing && editedSermon) {
      modal.showConfirm('¿Descartar cambios sin guardar?', () => {
        setIsEditing(false);
        setEditedSermon(null);
        onClose();
      });
    } else {
      onClose();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="bg-gradient-to-r from-[#1e3a5f] to-[#2d4f7f] p-8">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              {isEditing ? (
                <input
                  type="text"
                  value={currentSermon.title}
                  onChange={(e) =>
                    setEditedSermon({ ...currentSermon, title: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-white/20 rounded-lg bg-white/10 text-white placeholder-white/50 focus:ring-2 focus:ring-white focus:border-transparent outline-none text-3xl font-bold"
                />
              ) : (
                <h2 className="text-4xl font-bold text-white mb-3">
                  {currentSermon.title || 'Sin título'}
                </h2>
              )}
            </div>
            <button
              onClick={handleClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-all ml-4"
              title="Cerrar"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          {isEditing ? (
            <input
              type="text"
              value={currentSermon.theme}
              onChange={(e) =>
                setEditedSermon({ ...currentSermon, theme: e.target.value })
              }
              className="w-full px-4 py-2 border-2 border-white/20 rounded-lg bg-white/10 text-white placeholder-white/50 focus:ring-2 focus:ring-white focus:border-transparent outline-none text-lg"
            />
          ) : (
            <div className="flex items-center space-x-2">
              <BookOpen className="w-5 h-5 text-[#d4af38]" />
              <p className="text-xl text-white/90 font-serif italic">
                {currentSermon.theme}
              </p>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-4 bg-gray-50">
          {currentSermon.content.bibleText && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 overflow-hidden">
              <button
                onClick={() => !isEditing && toggleSection('bibleText')}
                disabled={isEditing}
                className="w-full p-5 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Texto Bíblico</h3>
                </div>
                {!isEditing && (expandedSections.has('bibleText') ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />)}
              </button>
              {(expandedSections.has('bibleText') || isEditing) && (
                <div className="px-6 pb-6 space-y-3 border-t border-gray-200">
                  {currentSermon.content.bibleTextReference && (
                    <p className="text-[#d4af38] font-bold text-lg">{currentSermon.content.bibleTextReference}</p>
                  )}
                  {isEditing ? (
                    <textarea
                      value={currentSermon.content.bibleText}
                      onChange={(e) =>
                        setEditedSermon({
                          ...currentSermon,
                          content: { ...currentSermon.content, bibleText: e.target.value },
                        })
                      }
                      className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none font-serif"
                    />
                  ) : (
                    <p className="text-gray-800 font-serif italic text-lg leading-relaxed whitespace-pre-wrap">
                      {currentSermon.content.bibleText}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {currentSermon.content.introduction && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 overflow-hidden">
              <div className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <List className="w-5 h-5 text-gray-600" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Introducción</h3>
                </div>
                {isEditing ? (
                  <textarea
                    value={currentSermon.content.introduction}
                    onChange={(e) =>
                      setEditedSermon({
                        ...currentSermon,
                        content: { ...currentSermon.content, introduction: e.target.value },
                      })
                    }
                    className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                  />
                ) : (
                  <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                    {currentSermon.content.introduction}
                  </p>
                )}
              </div>
            </div>
          )}

          {currentSermon.content.historicalContext && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-blue-200 overflow-hidden">
              <button
                onClick={() => !isEditing && toggleSection('context')}
                disabled={isEditing}
                className="w-full p-5 flex items-center justify-between hover:bg-blue-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Search className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Contexto Histórico</h3>
                </div>
                {!isEditing && (expandedSections.has('context') ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />)}
              </button>
              {(expandedSections.has('context') || isEditing) && (
                <div className="px-6 pb-6 bg-blue-50 border-t border-blue-200">
                  {isEditing ? (
                    <textarea
                      value={currentSermon.content.historicalContext}
                      onChange={(e) =>
                        setEditedSermon({
                          ...currentSermon,
                          content: { ...currentSermon.content, historicalContext: e.target.value },
                        })
                      }
                      className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                    />
                  ) : (
                    <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                      {currentSermon.content.historicalContext}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {currentSermon.content.points && currentSermon.content.points.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-gray-300 overflow-hidden">
              <button
                onClick={() => !isEditing && toggleSection('points')}
                disabled={isEditing}
                className="w-full p-5 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-lg flex items-center justify-center">
                    <List className="w-5 h-5 text-gray-700" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Puntos Principales</h3>
                </div>
                {!isEditing && (expandedSections.has('points') ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />)}
              </button>
              {(expandedSections.has('points') || isEditing) && (
                <div className="px-6 pb-6 space-y-4 bg-gray-50 border-t border-gray-200">
                  {currentSermon.content.points.map((point, index) => (
                    <div key={index} className="bg-white rounded-lg p-5 border-2 border-gray-200">
                      <div className="flex items-start space-x-3 mb-3">
                        <span className="flex items-center justify-center w-8 h-8 bg-[#d4af38] text-white rounded-full font-bold text-sm flex-shrink-0 mt-1">
                          {index + 1}
                        </span>
                        {isEditing ? (
                          <input
                            type="text"
                            value={point.title}
                            onChange={(e) => {
                              const newPoints = [...(currentSermon.content.points || [])];
                              newPoints[index] = { ...newPoints[index], title: e.target.value };
                              setEditedSermon({
                                ...currentSermon,
                                content: { ...currentSermon.content, points: newPoints },
                              });
                            }}
                            placeholder="Título del punto"
                            className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none font-bold text-lg"
                          />
                        ) : (
                          <h4 className="text-xl font-bold text-[#1e3a5f]">{point.title}</h4>
                        )}
                      </div>
                      {isEditing ? (
                        <textarea
                          value={point.content}
                          onChange={(e) => {
                            const newPoints = [...(currentSermon.content.points || [])];
                            newPoints[index] = { ...newPoints[index], content: e.target.value };
                            setEditedSermon({
                              ...currentSermon,
                              content: { ...currentSermon.content, points: newPoints },
                            });
                          }}
                          placeholder="Desarrollo del punto"
                          className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                        />
                      ) : (
                        <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap pl-11">
                          {point.content}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentSermon.content.newCovenantTruths && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-green-200 overflow-hidden">
              <button
                onClick={() => !isEditing && toggleSection('covenant')}
                disabled={isEditing}
                className="w-full p-5 flex items-center justify-between hover:bg-green-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Cross className="w-5 h-5 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Verdades del Nuevo Pacto</h3>
                </div>
                {!isEditing && (expandedSections.has('covenant') ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />)}
              </button>
              {(expandedSections.has('covenant') || isEditing) && (
                <div className="px-6 pb-6 bg-green-50 border-t border-green-200">
                  {isEditing ? (
                    <textarea
                      value={currentSermon.content.newCovenantTruths}
                      onChange={(e) =>
                        setEditedSermon({
                          ...currentSermon,
                          content: { ...currentSermon.content, newCovenantTruths: e.target.value },
                        })
                      }
                      className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                    />
                  ) : (
                    <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                      {currentSermon.content.newCovenantTruths}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {currentSermon.content.application && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-yellow-200 overflow-hidden">
              <button
                onClick={() => !isEditing && toggleSection('application')}
                disabled={isEditing}
                className="w-full p-5 flex items-center justify-between hover:bg-yellow-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Lightbulb className="w-5 h-5 text-yellow-600" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Aplicación Práctica</h3>
                </div>
                {!isEditing && (expandedSections.has('application') ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />)}
              </button>
              {(expandedSections.has('application') || isEditing) && (
                <div className="px-6 pb-6 bg-yellow-50 border-t border-yellow-200">
                  {isEditing ? (
                    <textarea
                      value={currentSermon.content.application}
                      onChange={(e) =>
                        setEditedSermon({
                          ...currentSermon,
                          content: { ...currentSermon.content, application: e.target.value },
                        })
                      }
                      className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                    />
                  ) : (
                    <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                      {currentSermon.content.application}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {currentSermon.content.conclusion && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-[#1e3a5f] overflow-hidden">
              <button
                onClick={() => !isEditing && toggleSection('conclusion')}
                disabled={isEditing}
                className="w-full p-5 flex items-center justify-between hover:bg-blue-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-[#1e3a5f] rounded-lg flex items-center justify-center">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a5f]">Conclusión</h3>
                </div>
                {!isEditing && (expandedSections.has('conclusion') ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />)}
              </button>
              {(expandedSections.has('conclusion') || isEditing) && (
                <div className="px-6 pb-6 bg-blue-50 border-t border-[#1e3a5f]/20">
                  {isEditing ? (
                    <textarea
                      value={currentSermon.content.conclusion}
                      onChange={(e) =>
                        setEditedSermon({
                          ...currentSermon,
                          content: { ...currentSermon.content, conclusion: e.target.value },
                        })
                      }
                      className="w-full h-32 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                    />
                  ) : (
                    <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                      {currentSermon.content.conclusion}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-200 bg-white flex justify-between items-center">
          {isEditing ? (
            <>
              <button
                onClick={handleCancelEdit}
                disabled={saving}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold flex items-center space-x-2 disabled:opacity-50"
              >
                <XCircle className="w-5 h-5" />
                <span>Cancelar</span>
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-3 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d4f7f] transition-all font-semibold flex items-center space-x-2 disabled:opacity-50 shadow-md"
              >
                <Save className="w-5 h-5" />
                <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="flex space-x-3">
                <button
                  onClick={handleClose}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold"
                >
                  Cerrar
                </button>
                <button
                  onClick={handleCopyToClipboard}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold flex items-center space-x-2"
                >
                  <Copy className="w-5 h-5" />
                  <span>Copiar</span>
                </button>
              </div>
              <div className="flex space-x-3">
                <Link
                  to={`/dashboard/generar-frases?sermon=${currentSermon.id}`}
                  className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all font-semibold flex items-center space-x-2 shadow-md"
                >
                  <Quote className="w-5 h-5" />
                  <span>Generar Frases</span>
                </Link>
                <button
                  onClick={handleEdit}
                  className="px-6 py-3 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold flex items-center space-x-2 shadow-md"
                >
                  <Edit2 className="w-5 h-5" />
                  <span>Editar</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
