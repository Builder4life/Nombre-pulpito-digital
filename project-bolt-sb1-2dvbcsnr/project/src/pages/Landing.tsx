import { Link } from 'react-router-dom';
import { BookOpen, Sparkles, Calendar, Globe, Check, ChevronRight } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="fixed top-0 w-full bg-white/95 backdrop-blur-sm shadow-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <BookOpen className="w-8 h-8 text-[#1e3a5f]" />
              <span className="text-xl font-bold text-[#1e3a5f]">Púlpito Digital</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/login"
                className="text-[#1e3a5f] hover:text-[#2d4f7f] font-medium transition-colors"
              >
                Entrar
              </Link>
              <Link
                to="/registro"
                className="bg-[#d4af38] text-white px-6 py-2 rounded-lg hover:bg-[#c19d2f] transition-all shadow-md hover:shadow-lg"
              >
                Comenzar
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4 bg-gradient-to-b from-[#1e3a5f] to-[#2d4f7f]">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
            Púlpito Digital
          </h1>
          <p className="text-2xl text-[#d4af38] font-semibold mb-4">
            La tecnología al servicio del Reino
          </p>
          <p className="text-lg text-gray-200 mb-10 max-w-3xl mx-auto leading-relaxed">
            Desarrolla sermones poderosos y genera contenido para tus redes en minutos.
            Tecnología que amplifica tu mensaje al mundo.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/registro"
              className="bg-[#d4af38] text-white px-8 py-4 rounded-lg hover:bg-[#c19d2f] transition-all shadow-lg hover:shadow-xl text-lg font-semibold flex items-center space-x-2"
            >
              <span>Comenzar Gratis</span>
              <ChevronRight className="w-5 h-5" />
            </Link>
            <button className="border-2 border-white text-white px-8 py-4 rounded-lg hover:bg-white/10 transition-all text-lg font-semibold">
              Ver Cómo Funciona
            </button>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-[#1e3a5f] text-center mb-4">
            ¿Cómo funciona?
          </h2>
          <p className="text-center text-gray-600 mb-12">
            Tres pasos simples para llevar tu mensaje más lejos
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow text-center">
              <div className="w-16 h-16 bg-[#1e3a5f] rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-white">1</span>
              </div>
              <h3 className="text-xl font-bold text-[#1e3a5f] mb-3">
                Escribe tu tema
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Ingresa el texto bíblico o el tema sobre el que deseas predicar
              </p>
            </div>
            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow text-center">
              <div className="w-16 h-16 bg-[#d4af38] rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-white">2</span>
              </div>
              <h3 className="text-xl font-bold text-[#1e3a5f] mb-3">
                Genera tu sermón
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Nuestra IA crea un bosquejo completo que puedes personalizar
              </p>
            </div>
            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow text-center">
              <div className="w-16 h-16 bg-[#1e3a5f] rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-white">3</span>
              </div>
              <h3 className="text-xl font-bold text-[#1e3a5f] mb-3">
                Comparte en redes
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Genera automáticamente posts, reels y carruseles para Instagram
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-[#1e3a5f] text-center mb-4">
            Características
          </h2>
          <p className="text-center text-gray-600 mb-12">
            Todo lo que necesitas para potenciar tu ministerio
          </p>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-gradient-to-br from-[#1e3a5f] to-[#2d4f7f] p-8 rounded-xl text-white">
              <Sparkles className="w-12 h-12 mb-4 text-[#d4af38]" />
              <h3 className="text-2xl font-bold mb-3">Asistente de Sermones</h3>
              <p className="text-gray-200 leading-relaxed">
                Genera bosquejos estructurados con introducción, puntos principales,
                conclusión y aplicación práctica. Todo basado en principios bíblicos sólidos.
              </p>
            </div>
            <div className="bg-gradient-to-br from-[#d4af38] to-[#c19d2f] p-8 rounded-xl text-white">
              <Globe className="w-12 h-12 mb-4" />
              <h3 className="text-2xl font-bold mb-3">Generador de Contenido</h3>
              <p className="text-gray-100 leading-relaxed">
                Convierte tus sermones en contenido listo para redes sociales. Posts,
                scripts para Reels y diseños para carruseles de Instagram.
              </p>
            </div>
            <div className="bg-gradient-to-br from-gray-700 to-gray-800 p-8 rounded-xl text-white">
              <Calendar className="w-12 h-12 mb-4 text-[#d4af38]" />
              <h3 className="text-2xl font-bold mb-3">Calendario de Publicación</h3>
              <p className="text-gray-200 leading-relaxed">
                Organiza y planifica tu contenido. Guarda todos tus sermones y
                contenido generado en un solo lugar.
              </p>
            </div>
            <div className="bg-gradient-to-br from-[#2d4f7f] to-[#1e3a5f] p-8 rounded-xl text-white">
              <BookOpen className="w-12 h-12 mb-4 text-[#d4af38]" />
              <h3 className="text-2xl font-bold mb-3">Todo en Español</h3>
              <p className="text-gray-200 leading-relaxed">
                Diseñado específicamente para pastores hispanos. Contenido contextualizado
                para la cultura y el ministerio latinoamericano.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-[#1e3a5f] text-center mb-4">
            Precios
          </h2>
          <p className="text-center text-gray-600 mb-12">
            Elige el plan perfecto para tu ministerio
          </p>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border-2 border-gray-200">
              <h3 className="text-2xl font-bold text-[#1e3a5f] mb-2">Gratis</h3>
              <div className="mb-6">
                <span className="text-4xl font-bold text-[#1e3a5f]">$0</span>
                <span className="text-gray-600">/mes</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">3 predicaciones por mes</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">3 contenidos para redes por mes</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">1 prueba de Exégeta Bíblico</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">1 prueba de Series</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">1 prueba de Frases</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">1 prueba de Plantillas</span>
                </li>
              </ul>
              <Link
                to="/registro"
                className="block w-full bg-gray-200 text-[#1e3a5f] py-3 rounded-lg hover:bg-gray-300 transition-colors text-center font-semibold"
              >
                Comenzar Gratis
              </Link>
            </div>

            <div className="bg-gradient-to-b from-[#1e3a5f] to-[#2d4f7f] p-8 rounded-xl shadow-xl transform scale-105 border-4 border-[#d4af38] relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-[#d4af38] text-white px-4 py-1 rounded-full text-sm font-bold">
                Más Popular
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Pastor</h3>
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">$14.99</span>
                <span className="text-gray-300">/mes</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">Predicaciones ilimitadas</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">Contenido para redes ilimitado</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">Exégeta Bíblico ilimitado</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">Series ilimitadas</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">Frases y Plantillas ilimitadas</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">Mi Bienestar + Temas Difíciles</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-5 h-5 text-[#d4af38] mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-white font-medium">14 categorías completas</span>
                </li>
              </ul>
              <Link
                to="/registro"
                className="block w-full bg-[#d4af38] text-white py-3 rounded-lg hover:bg-[#c19d2f] transition-colors text-center font-semibold shadow-lg"
              >
                Empezar Ahora
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-[#1e3a5f] text-center mb-12">
            Lo que dicen los pastores
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-gray-50 p-8 rounded-xl">
              <p className="text-gray-700 mb-4 italic leading-relaxed">
                "Púlpito Digital me ha ayudado a organizar mejor mis sermones y
                llegar a más personas a través de las redes sociales. ¡Increíble herramienta!"
              </p>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-[#1e3a5f] rounded-full flex items-center justify-center text-white font-bold mr-3">
                  JG
                </div>
                <div>
                  <p className="font-semibold text-[#1e3a5f]">Pastor Juan García</p>
                  <p className="text-sm text-gray-600">Iglesia El Encuentro</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 p-8 rounded-xl">
              <p className="text-gray-700 mb-4 italic leading-relaxed">
                "La facilidad de uso es excepcional. Ahora puedo dedicar más tiempo
                a ministrar y menos tiempo preparando contenido digital."
              </p>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-[#d4af38] rounded-full flex items-center justify-center text-white font-bold mr-3">
                  MR
                </div>
                <div>
                  <p className="font-semibold text-[#1e3a5f]">Pastora María Rodríguez</p>
                  <p className="text-sm text-gray-600">Iglesia Vida Nueva</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#1e3a5f] text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <BookOpen className="w-6 h-6 text-[#d4af38]" />
                <span className="font-bold text-lg">Púlpito Digital</span>
              </div>
              <p className="text-gray-300 text-sm">
                La tecnología al servicio del Reino
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Producto</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Características</a></li>
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Precios</a></li>
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Testimonios</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Recursos</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Tutoriales</a></li>
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Soporte</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Legal</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Términos</a></li>
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Privacidad</a></li>
                <li><a href="#" className="hover:text-[#d4af38] transition-colors">Contacto</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-700 pt-8 text-center text-sm text-gray-400">
            © 2025 Púlpito Digital. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}
