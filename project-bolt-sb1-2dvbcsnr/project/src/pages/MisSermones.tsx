import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Trash2, Sparkles, FileText, MessageSquare, Palette, Quote } from 'lucide-react';
import { supabase, Sermon } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import ViewSermonModal from '../components/ViewSermonModal';
import { useModal } from '../contexts/ModalContext';

type GeneratedContentCounts = {
  [sermonId: string]: {
    post: number;
    reel: number;
    carrusel: number;
  };
};

export default function MisSermones() {
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [loading, setLoading] = useState(true);
  const [contentCounts, setContentCounts] = useState<GeneratedContentCounts>({});
  const [selectedSermon, setSelectedSermon] = useState<Sermon | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useAuth();
  const modal = useModal();

  useEffect(() => {
    loadSermons();
  }, [user]);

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

      if (data && data.length > 0) {
        await loadContentCounts(data.map(s => s.id));
      }
    } catch (error) {
      console.error('Error loading sermons:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadContentCounts = async (sermonIds: string[]) => {
    try {
      const { data, error } = await supabase
        .from('generated_content')
        .select('sermon_id, content_type')
        .in('sermon_id', sermonIds);

      if (error) throw error;

      const counts: GeneratedContentCounts = {};

      sermonIds.forEach(id => {
        counts[id] = { post: 0, reel: 0, carrusel: 0 };
      });

      data?.forEach(item => {
        if (item.sermon_id && counts[item.sermon_id]) {
          const type = item.content_type as 'post' | 'reel' | 'carrusel';
          counts[item.sermon_id][type]++;
        }
      });

      setContentCounts(counts);
    } catch (error) {
      console.error('Error loading content counts:', error);
    }
  };

  const handleDelete = async (id: string) => {
    modal.showConfirm('¿Estás seguro de que deseas eliminar esta predicación?', async () => {
      try {
        const { error } = await supabase.from('sermons').delete().eq('id', id);

        if (error) throw error;
        setSermons(sermons.filter((s) => s.id !== id));
      } catch (error) {
        console.error('Error deleting sermon:', error);
        modal.showError('Error al eliminar la predicación');
      }
    });
  };

  const handleViewSermon = (sermon: Sermon) => {
    setSelectedSermon(sermon);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedSermon(null);
  };

  const handleSermonUpdate = () => {
    loadSermons();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a5f]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Mis Predicaciones</h2>
          <p className="text-gray-600">
            {sermons.length === 0
              ? 'Aún no has creado ninguna predicación'
              : `${sermons.length} predicación${sermons.length !== 1 ? 'es' : ''} guardada${sermons.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <Link
          to="/dashboard/sermon/nuevo"
          className="bg-[#d4af38] text-white px-6 py-3 rounded-lg hover:bg-[#c19d2f] transition-all font-semibold shadow-md hover:shadow-lg"
        >
          Crear Nueva Predicación
        </Link>
      </div>

      {sermons.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No tienes predicaciones guardadas
          </h3>
          <p className="text-gray-600 mb-6">
            Comienza creando tu primera predicación con la ayuda de nuestra IA
          </p>
          <Link
            to="/dashboard/sermon/nuevo"
            className="inline-block bg-[#1e3a5f] text-white px-8 py-3 rounded-lg hover:bg-[#2d4f7f] transition-all font-semibold"
          >
            Crear Primera Predicación
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sermons.map((sermon) => (
            <div
              key={sermon.id}
              className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border-2 border-gray-100"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-[#1e3a5f] mb-2">
                    {sermon.title || 'Sin título'}
                  </h3>
                  <p className="text-gray-600 mb-3">
                    <span className="font-semibold">Tema:</span> {sermon.theme}
                  </p>
                  <p className="text-sm text-gray-500">
                    Creado el {formatDate(sermon.created_at)}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleViewSermon(sermon)}
                    className="p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all"
                    title="Ver predicación"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <Link
                    to={`/dashboard/contenido?sermon=${sermon.id}`}
                    className="p-3 bg-[#d4af38] text-white rounded-lg hover:bg-[#c19d2f] transition-all"
                    title="Generar contenido"
                  >
                    <Sparkles className="w-5 h-5" />
                  </Link>
                  <Link
                    to={`/dashboard/generar-frases?sermon=${sermon.id}`}
                    className="p-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
                    title="Generar frases"
                  >
                    <Quote className="w-5 h-5" />
                  </Link>
                  <Link
                    to={`/dashboard/plantilla-visual?sermon=${sermon.id}`}
                    className="p-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-all"
                    title="Crear plantilla visual"
                  >
                    <Palette className="w-5 h-5" />
                  </Link>
                  <button
                    onClick={() => handleDelete(sermon.id)}
                    className="p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
                    title="Eliminar"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {sermon.content.introduction && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-gray-700 line-clamp-2">
                    {sermon.content.introduction}
                  </p>
                </div>
              )}

              {contentCounts[sermon.id] && (contentCounts[sermon.id].post > 0 || contentCounts[sermon.id].reel > 0 || contentCounts[sermon.id].carrusel > 0) && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-[#d4af38]" />
                      <span className="text-sm font-semibold text-gray-700">Contenido generado:</span>
                    </div>
                    <div className="flex space-x-3 text-sm text-gray-600">
                      {contentCounts[sermon.id].post > 0 && (
                        <span className="bg-blue-50 px-3 py-1 rounded-full font-medium">
                          {contentCounts[sermon.id].post} Posts
                        </span>
                      )}
                      {contentCounts[sermon.id].reel > 0 && (
                        <span className="bg-purple-50 px-3 py-1 rounded-full font-medium">
                          {contentCounts[sermon.id].reel} Reels
                        </span>
                      )}
                      {contentCounts[sermon.id].carrusel > 0 && (
                        <span className="bg-green-50 px-3 py-1 rounded-full font-medium">
                          {contentCounts[sermon.id].carrusel} Carruseles
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ViewSermonModal
        sermon={selectedSermon}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onUpdate={handleSermonUpdate}
      />
    </div>
  );
}
