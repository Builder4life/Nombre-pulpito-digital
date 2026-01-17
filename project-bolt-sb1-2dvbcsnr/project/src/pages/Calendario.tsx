import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, X, Calendar as CalendarIcon, Check, Clock, Link as LinkIcon } from 'lucide-react';
import { supabase, Sermon } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useModal } from '../contexts/ModalContext';

type CalendarEntry = {
  id: string;
  user_id: string;
  sermon_id: string | null;
  scheduled_date: string;
  title: string;
  bible_text: string;
  service_type: string;
  notes: string;
  status: 'scheduled' | 'ready' | 'completed';
  created_at: string;
  updated_at: string;
  sermon?: {
    title: string;
  };
};

type ModalData = {
  id?: string;
  scheduled_date: string;
  title: string;
  bible_text: string;
  service_type: string;
  notes: string;
  sermon_id: string | null;
};

const SERVICE_TYPES = [
  'Domingo AM',
  'Domingo PM',
  'Miércoles',
  'Estudio Bíblico',
  'Especial',
];

export default function Calendario() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState<ModalData>({
    scheduled_date: '',
    title: '',
    bible_text: '',
    service_type: 'Domingo AM',
    notes: '',
    sermon_id: null,
  });
  const [linkingSermon, setLinkingSermon] = useState(false);
  const { user } = useAuth();
  const modal = useModal();

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, currentDate]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadEntries(), loadSermons()]);
    setLoading(false);
  };

  const loadEntries = async () => {
    if (!user) return;

    try {
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

      const { data, error } = await supabase
        .from('sermon_calendar')
        .select(`
          *,
          sermons (
            title
          )
        `)
        .eq('user_id', user.id)
        .gte('scheduled_date', startOfMonth.toISOString().split('T')[0])
        .lte('scheduled_date', endOfMonth.toISOString().split('T')[0])
        .order('scheduled_date', { ascending: true });

      if (error) throw error;

      const formattedData = data?.map(item => ({
        ...item,
        sermon: Array.isArray(item.sermons) ? item.sermons[0] : item.sermons,
      })) || [];

      setEntries(formattedData);
    } catch (error) {
      console.error('Error loading calendar entries:', error);
    }
  };

  const loadSermons = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('sermons')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSermons(data || []);
    } catch (error) {
      console.error('Error loading sermons:', error);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek };
  };

  const getEntryForDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return entries.find(entry => entry.scheduled_date === dateStr);
  };

  const handleDayClick = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const existingEntry = getEntryForDate(day);

    if (existingEntry) {
      setModalData({
        id: existingEntry.id,
        scheduled_date: existingEntry.scheduled_date,
        title: existingEntry.title,
        bible_text: existingEntry.bible_text,
        service_type: existingEntry.service_type,
        notes: existingEntry.notes,
        sermon_id: existingEntry.sermon_id,
      });
    } else {
      setModalData({
        scheduled_date: dateStr,
        title: '',
        bible_text: '',
        service_type: 'Domingo AM',
        notes: '',
        sermon_id: null,
      });
    }

    setShowModal(true);
    setLinkingSermon(false);
  };

  const handleSave = async () => {
    if (!user) return;

    if (!modalData.title.trim()) {
      modal.showError('Por favor ingresa un título para la predicación');
      return;
    }

    try {
      const status = modalData.sermon_id ? 'ready' : 'scheduled';

      if (modalData.id) {
        const { error } = await supabase
          .from('sermon_calendar')
          .update({
            title: modalData.title,
            bible_text: modalData.bible_text,
            service_type: modalData.service_type,
            notes: modalData.notes,
            sermon_id: modalData.sermon_id,
            status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', modalData.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('sermon_calendar')
          .insert({
            user_id: user.id,
            scheduled_date: modalData.scheduled_date,
            title: modalData.title,
            bible_text: modalData.bible_text,
            service_type: modalData.service_type,
            notes: modalData.notes,
            sermon_id: modalData.sermon_id,
            status,
          });

        if (error) throw error;
      }

      setShowModal(false);
      await loadEntries();
    } catch (error) {
      console.error('Error saving entry:', error);
      modal.showError('Error al guardar la predicación programada');
    }
  };

  const handleDelete = async () => {
    if (!modalData.id) return;

    modal.showConfirm('¿Estás seguro de que deseas eliminar esta predicación programada?', async () => {
      try {
        const { error } = await supabase
          .from('sermon_calendar')
          .delete()
          .eq('id', modalData.id);

        if (error) throw error;

        setShowModal(false);
        await loadEntries();
      } catch (error) {
        console.error('Error deleting entry:', error);
        modal.showError('Error al eliminar la predicación programada');
      }
    });
  };

  const handleLinkSermon = (sermonId: string) => {
    const sermon = sermons.find(s => s.id === sermonId);
    if (sermon) {
      setModalData({
        ...modalData,
        sermon_id: sermonId,
        title: sermon.title,
        bible_text: sermon.theme,
      });
      setLinkingSermon(false);
    }
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const currentMonth = () => {
    setCurrentDate(new Date());
  };

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
  const monthName = currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

  const getUpcomingSermons = () => {
    const today = new Date().toISOString().split('T')[0];
    return entries
      .filter(entry => entry.scheduled_date >= today)
      .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
      .slice(0, 5);
  };

  const getMonthStats = () => {
    const scheduled = entries.filter(e => e.status === 'scheduled').length;
    const ready = entries.filter(e => e.status === 'ready').length;
    const completed = entries.filter(e => e.status === 'completed').length;
    return { scheduled, ready, completed, total: entries.length };
  };

  const stats = getMonthStats();
  const upcomingSermons = getUpcomingSermons();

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
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Calendario de Predicación</h2>
        <p className="text-gray-600">Planifica y organiza tus predicaciones</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <button
                onClick={previousMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-6 h-6 text-[#1e3a5f]" />
              </button>

              <h3 className="text-xl font-bold text-[#1e3a5f] capitalize">{monthName}</h3>

              <div className="flex space-x-2">
                <button
                  onClick={currentMonth}
                  className="px-4 py-2 text-sm font-semibold text-[#1e3a5f] hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Hoy
                </button>
                <button
                  onClick={nextMonth}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-6 h-6 text-[#1e3a5f]" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-4">
              {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day) => (
                <div key={day} className="text-center font-semibold text-gray-600 text-sm py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: startingDayOfWeek }).map((_, index) => (
                <div key={`empty-${index}`} className="aspect-square"></div>
              ))}

              {Array.from({ length: daysInMonth }).map((_, index) => {
                const day = index + 1;
                const entry = getEntryForDate(day);
                const isToday =
                  new Date().getDate() === day &&
                  new Date().getMonth() === currentDate.getMonth() &&
                  new Date().getFullYear() === currentDate.getFullYear();

                return (
                  <button
                    key={day}
                    onClick={() => handleDayClick(day)}
                    className={`aspect-square p-2 rounded-lg border-2 transition-all hover:shadow-md ${
                      isToday
                        ? 'border-[#d4af38] bg-[#fff9e6]'
                        : 'border-gray-200 hover:border-[#1e3a5f]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-gray-700 mb-1">{day}</div>
                    {entry && (
                      <div className="text-xs">
                        <div
                          className={`w-2 h-2 rounded-full mx-auto mb-1 ${
                            entry.status === 'ready'
                              ? 'bg-green-500'
                              : entry.status === 'completed'
                              ? 'bg-blue-500'
                              : 'bg-[#d4af38]'
                          }`}
                        ></div>
                        <div className="text-gray-600 truncate leading-tight">{entry.title}</div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center space-x-6 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-[#d4af38]"></div>
                  <span className="text-gray-600">Programado</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span className="text-gray-600">Listo</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-gray-600">Completado</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-4">Este mes</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total programados</span>
                <span className="font-bold text-[#1e3a5f]">{stats.total}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Listos</span>
                <span className="font-bold text-green-600">{stats.ready}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Completados</span>
                <span className="font-bold text-blue-600">{stats.completed}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-[#1e3a5f] mb-4">Próximas predicaciones</h3>
            {upcomingSermons.length === 0 ? (
              <p className="text-gray-500 text-sm">No hay predicaciones programadas</p>
            ) : (
              <div className="space-y-3">
                {upcomingSermons.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-start space-x-2">
                      <CalendarIcon className="w-4 h-4 text-[#d4af38] mt-1 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-[#1e3a5f] truncate">
                          {entry.title}
                        </p>
                        <p className="text-xs text-gray-600">
                          {new Date(entry.scheduled_date).toLocaleDateString('es-ES', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center">
              <h3 className="text-2xl font-bold text-[#1e3a5f]">
                {modalData.id ? 'Editar Predicación Programada' : 'Programar Predicación'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6 text-gray-600" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
                  Fecha programada
                </label>
                <input
                  type="date"
                  value={modalData.scheduled_date}
                  onChange={(e) =>
                    setModalData({ ...modalData, scheduled_date: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                />
              </div>

              {!linkingSermon && (
                <button
                  onClick={() => setLinkingSermon(true)}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d4f7f] transition-all font-semibold"
                >
                  <LinkIcon className="w-5 h-5" />
                  <span>Vincular predicación existente</span>
                </button>
              )}

              {linkingSermon && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-3">
                    <label className="block text-sm font-semibold text-[#1e3a5f]">
                      Selecciona una predicación
                    </label>
                    <button
                      onClick={() => setLinkingSermon(false)}
                      className="text-sm text-gray-600 hover:text-gray-800"
                    >
                      Cancelar
                    </button>
                  </div>
                  <select
                    value={modalData.sermon_id || ''}
                    onChange={(e) => handleLinkSermon(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                  >
                    <option value="">-- Selecciona una predicación --</option>
                    {sermons.map((sermon) => (
                      <option key={sermon.id} value={sermon.id}>
                        {sermon.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modalData.sermon_id && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2 text-green-800">
                    <Check className="w-5 h-5" />
                    <span className="font-semibold">Predicación vinculada</span>
                  </div>
                  <button
                    onClick={() => setModalData({ ...modalData, sermon_id: null })}
                    className="mt-2 text-sm text-red-600 hover:text-red-800"
                  >
                    Desvincular
                  </button>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
                  Título de la predicación
                </label>
                <input
                  type="text"
                  value={modalData.title}
                  onChange={(e) => setModalData({ ...modalData, title: e.target.value })}
                  placeholder="Ej: La gracia que transforma"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
                  Texto bíblico principal
                </label>
                <input
                  type="text"
                  value={modalData.bible_text}
                  onChange={(e) => setModalData({ ...modalData, bible_text: e.target.value })}
                  placeholder="Ej: Efesios 2:8-10"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
                  Tipo de servicio
                </label>
                <select
                  value={modalData.service_type}
                  onChange={(e) => setModalData({ ...modalData, service_type: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                >
                  {SERVICE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1e3a5f] mb-2">
                  Notas (opcional)
                </label>
                <textarea
                  value={modalData.notes}
                  onChange={(e) => setModalData({ ...modalData, notes: e.target.value })}
                  placeholder="Añade notas o recordatorios..."
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none resize-none"
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6 flex justify-between items-center">
              {modalData.id && (
                <button
                  onClick={handleDelete}
                  className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all font-semibold"
                >
                  Eliminar
                </button>
              )}
              <div className={`flex space-x-3 ${!modalData.id ? 'w-full' : ''}`}>
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 text-[#1e3a5f] rounded-lg hover:bg-gray-300 transition-all font-semibold"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 px-6 py-3 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all font-semibold"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
