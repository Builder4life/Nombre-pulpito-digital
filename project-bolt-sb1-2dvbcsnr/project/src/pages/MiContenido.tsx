import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, Trash2, Filter, MessageSquare, FileText, Palette } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useModal } from '../contexts/ModalContext';

type GeneratedContent = {
  id: string;
  sermon_id: string | null;
  content_type: string;
  content: string;
  created_at: string;
  sermon?: {
    title: string;
  };
};

type FilterType = 'all' | 'post' | 'reel' | 'carrusel';

export default function MiContenido() {
  const [content, setContent] = useState<GeneratedContent[]>([]);
  const [filteredContent, setFilteredContent] = useState<GeneratedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { user } = useAuth();
  const modal = useModal();

  useEffect(() => {
    loadContent();
  }, [user]);

  useEffect(() => {
    if (filter === 'all') {
      setFilteredContent(content);
    } else {
      setFilteredContent(content.filter(item => item.content_type === filter));
    }
  }, [filter, content]);

  const loadContent = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('generated_content')
        .select(`
          id,
          sermon_id,
          content_type,
          content,
          created_at,
          sermons (
            title
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = data?.map(item => ({
        id: item.id,
        sermon_id: item.sermon_id,
        content_type: item.content_type,
        content: item.content,
        created_at: item.created_at,
        sermon: Array.isArray(item.sermons) ? item.sermons[0] : item.sermons,
      })) || [];

      setContent(formattedData);
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    modal.showConfirm('¿Estás seguro de que deseas eliminar este contenido?', async () => {
      try {
        const { error } = await supabase
          .from('generated_content')
          .delete()
          .eq('id', id);

        if (error) throw error;
        setContent(content.filter(item => item.id !== id));
      } catch (error) {
        console.error('Error deleting content:', error);
        modal.showError('Error al eliminar el contenido');
      }
    });
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Error copying text:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getContentTypeLabel = (type: string) => {
    switch (type) {
      case 'post':
        return 'Post';
      case 'reel':
        return 'Reel';
      case 'carrusel':
        return 'Carrusel';
      default:
        return type;
    }
  };

  const getContentTypeColor = (type: string) => {
    switch (type) {
      case 'post':
        return 'bg-blue-100 text-blue-800';
      case 'reel':
        return 'bg-purple-100 text-purple-800';
      case 'carrusel':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const counts = {
    all: content.length,
    post: content.filter(item => item.content_type === 'post').length,
    reel: content.filter(item => item.content_type === 'reel').length,
    carrusel: content.filter(item => item.content_type === 'carrusel').length,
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
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#1e3a5f] mb-2">Mi Contenido</h2>
        <p className="text-gray-600">
          {content.length === 0
            ? 'Aún no has generado contenido'
            : `${content.length} contenido${content.length !== 1 ? 's' : ''} generado${content.length !== 1 ? 's' : ''}`}
        </p>
      </div>

      {content.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No tienes contenido generado
          </h3>
          <p className="text-gray-600 mb-6">
            Genera contenido para redes sociales desde tus sermones
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <div className="flex items-center space-x-2 mb-4">
              <Filter className="w-5 h-5 text-[#1e3a5f]" />
              <h3 className="text-lg font-semibold text-[#1e3a5f]">Filtrar por tipo</h3>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filter === 'all'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Todos ({counts.all})
              </button>
              <button
                onClick={() => setFilter('post')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filter === 'post'
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                Posts ({counts.post})
              </button>
              <button
                onClick={() => setFilter('reel')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filter === 'reel'
                    ? 'bg-purple-600 text-white'
                    : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                }`}
              >
                Reels ({counts.reel})
              </button>
              <button
                onClick={() => setFilter('carrusel')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filter === 'carrusel'
                    ? 'bg-green-600 text-white'
                    : 'bg-green-50 text-green-700 hover:bg-green-100'
                }`}
              >
                Carruseles ({counts.carrusel})
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {filteredContent.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border-2 border-gray-100"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${getContentTypeColor(
                          item.content_type
                        )}`}
                      >
                        {getContentTypeLabel(item.content_type)}
                      </span>
                      {item.sermon && (
                        <span className="text-sm text-gray-600">
                          <FileText className="w-4 h-4 inline mr-1" />
                          {item.sermon.title}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      Creado el {formatDate(item.created_at)}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleCopy(item.content, item.id)}
                      className="p-3 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d4f7f] transition-all"
                      title="Copiar"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <Copy className="w-5 h-5" />
                      )}
                    </button>
                    <Link
                      to={`/dashboard/plantilla-visual?content=${item.id}`}
                      className="p-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-all"
                      title="Crear plantilla visual"
                    >
                      <Palette className="w-5 h-5" />
                    </Link>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
                      title="Eliminar"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {item.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
