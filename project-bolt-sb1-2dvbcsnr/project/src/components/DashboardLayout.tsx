import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Home, FileText, PlusCircle, Sparkles, CreditCard, LogOut, MessageSquare, Palette, Calendar, Library, Heart, Lock, BookOpenCheck, Quote } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Inicio', premium: false },
    { path: '/dashboard/sermon/nuevo', icon: PlusCircle, label: 'Nueva Predicación', premium: false },
    { path: '/dashboard/sermones', icon: FileText, label: 'Mis Predicaciones', premium: false },
    { path: '/dashboard/contenido', icon: Sparkles, label: 'Generar Contenido', premium: false },
    { path: '/dashboard/generar-frases', icon: Quote, label: 'Frases para Redes', premium: false },
    { path: '/dashboard/mi-contenido', icon: MessageSquare, label: 'Mi Contenido', premium: false },
    { path: '/dashboard/plantilla-visual', icon: Palette, label: 'Plantillas', premium: false },
    { path: '/dashboard/exegeta', icon: BookOpenCheck, label: 'Exégeta Bíblico', premium: true },
    { path: '/dashboard/calendario', icon: Calendar, label: 'Calendario', premium: false },
    { path: '/dashboard/series', icon: Library, label: 'Series', premium: true },
    { path: '/dashboard/bienestar', icon: Heart, label: 'Mi Bienestar', premium: true },
    { path: '/dashboard/plan', icon: CreditCard, label: 'Mi Plan', premium: false },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-64 bg-[#1e3a5f] text-white fixed h-full flex flex-col">
        <div className="p-6 border-b border-[#2d4f7f]">
          <Link to="/dashboard" className="flex items-center space-x-2">
            <BookOpen className="w-8 h-8 text-[#d4af38]" />
            <span className="text-xl font-bold">Púlpito Digital</span>
          </Link>
        </div>

        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              const isLocked = item.premium && profile?.plan === 'free' && !profile?.is_admin;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg transition-all ${
                      isActive
                        ? 'bg-[#d4af38] text-white font-semibold'
                        : 'text-gray-300 hover:bg-[#2d4f7f] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </div>
                    {isLocked && <Lock className="w-4 h-4" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-[#2d4f7f]">
          <button
            onClick={handleSignOut}
            className="flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-[#2d4f7f] hover:text-white transition-all w-full"
          >
            <LogOut className="w-5 h-5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 ml-64">
        <header className="bg-white shadow-sm sticky top-0 z-10">
          <div className="px-8 py-4">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-[#1e3a5f]">
                Hola, Pastor {profile?.name || 'Usuario'}
              </h1>
              {profile?.is_admin && (
                <span className="px-3 py-1 bg-[#d4af38] text-white text-xs font-bold rounded-full shadow-sm">
                  ADMIN
                </span>
              )}
            </div>
            <p className="text-gray-600 text-sm mt-1">
              Plan: <span className="font-semibold capitalize">{profile?.plan === 'free' ? 'Gratis' : 'Pastor'}</span>
            </p>
          </div>
        </header>

        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
