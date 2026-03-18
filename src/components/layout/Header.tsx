import { useLocation } from 'react-router-dom';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();

  const getPageTitle = () => {
    const titles: Record<string, string> = {
      '/dashboard': 'Panel Principal',
      '/attendance': 'Asistencia',
      '/students': 'Alumnos',
      '/reports': 'Reportes',
      '/student-report': 'Reporte Individual',
      '/settings': 'Ajustes',
    };
    return titles[location.pathname] || 'Sistema de Asistencia';
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="flex items-center justify-between px-4 lg:px-6 py-3 lg:py-4">
        {/* Botón menú móvil + Título */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <i className="ri-menu-line text-2xl text-gray-700"></i>
          </button>
          <h2 className="text-lg lg:text-xl font-bold text-[#071544]">{getPageTitle()}</h2>
        </div>

        {/* Usuario */}
        <div className="flex items-center gap-2 lg:gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-semibold text-gray-900">Administrador</p>
            <p className="text-xs text-gray-500">Colegio Blas Pascal</p>
          </div>
          <div className="w-9 h-9 lg:w-10 lg:h-10 bg-gradient-to-br from-[#071544] to-[#0a1d5c] rounded-full flex items-center justify-center">
            <i className="ri-user-line text-[#F0C040] text-lg lg:text-xl"></i>
          </div>
        </div>
      </div>
    </header>
  );
}
