import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { logout } = useAuth();

  const menuItems = [
    { path: '/', icon: 'ri-dashboard-line', label: 'Panel Principal' },
    { path: '/attendance', icon: 'ri-qr-scan-line', label: 'Asistencia' },
    { path: '/students', icon: 'ri-group-line', label: 'Alumnos' },
    { path: '/reports', icon: 'ri-file-chart-line', label: 'Reportes' },
    { path: '/student-report', icon: 'ri-file-user-line', label: 'Reporte Individual' },
    { path: '/settings', icon: 'ri-settings-3-line', label: 'Ajustes' },
  ];

  const handleNavClick = () => {
    onClose();
  };

  const SidebarContent = ({ showClose }: { showClose?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-5 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-[#071544] to-[#0a1d5c] rounded-lg flex items-center justify-center">
            <i className="ri-school-line text-[#F0C040] text-xl"></i>
          </div>
          <div>
            <h1 className="text-base font-bold text-[#071544]">Colegio Blas</h1>
            <p className="text-xs text-gray-500">Sistema de Asistencia</p>
          </div>
        </div>
        {showClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 cursor-pointer"
          >
            <i className="ri-close-line text-xl text-gray-600"></i>
          </button>
        )}
      </div>

      {/* Menú */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#071544] text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`
                }
              >
                <i className={`${item.icon} text-xl w-5 h-5 flex items-center justify-center`}></i>
                <span className="text-sm font-medium">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Cerrar Sesión */}
      <div className="p-4 border-t border-gray-200">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 whitespace-nowrap cursor-pointer"
        >
          <i className="ri-logout-box-line text-xl w-5 h-5 flex items-center justify-center"></i>
          <span className="text-sm font-medium">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar fijo en escritorio */}
      <aside className="hidden lg:flex flex-col fixed top-0 left-0 h-full w-64 bg-white border-r border-gray-200 z-50">
        <SidebarContent />
      </aside>

      {/* Overlay móvil */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer móvil */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white shadow-2xl z-50 lg:hidden transition-transform duration-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent showClose />
      </aside>
    </>
  );
}