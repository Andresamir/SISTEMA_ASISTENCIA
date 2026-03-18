import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';

export default function Login() {
  const { isAuthenticated, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      window.REACT_APP_NAVIGATE('/');
    }
  }, [isAuthenticated]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const success = login(username, password);
    
    if (success) {
      window.REACT_APP_NAVIGATE('/');
    } else {
      setError('Usuario o contraseña incorrectos');
      setIsLoading(false);
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4"
      style={{ 
        background: 'linear-gradient(135deg, #071544 0%, #0A1F5C 50%, #1A3580 100%)'
      }}
    >
      <div className="w-full max-w-md">
        {/* Logo y título */}
        <div className="text-center mb-8">
          <div className="inline-block bg-white/10 backdrop-blur-sm rounded-3xl p-6 mb-6 shadow-2xl">
            <img
              src="https://public.readdy.ai/ai/img_res/0dd450a8-8882-47db-b039-466e489cfbcd.png"
              alt="Logo Blas Pascal"
              className="w-24 h-24 md:w-28 md:h-28 object-contain drop-shadow-2xl mx-auto"
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
            I.E.P. "Blas Pascal"
          </h1>
          <p 
            className="text-sm md:text-base font-medium"
            style={{ color: '#F0C040' }}
          >
            Sistema de Control de Asistencia
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-6 text-center">
            Iniciar Sesión
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Campo Usuario */}
            <div>
              <label 
                htmlFor="username" 
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i className="ri-user-line text-gray-400 text-lg"></i>
                </div>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 md:py-3.5 border-2 border-gray-200 rounded-xl text-sm md:text-base focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                  placeholder="Ingresa tu usuario"
                  required
                  autoComplete="username"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Campo Contraseña */}
            <div>
              <label 
                htmlFor="password" 
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i className="ri-lock-line text-gray-400 text-lg"></i>
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 md:py-3.5 border-2 border-gray-200 rounded-xl text-sm md:text-base focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                  placeholder="Ingresa tu contraseña"
                  required
                  autoComplete="current-password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center cursor-pointer"
                  disabled={isLoading}
                >
                  <i className={`${showPassword ? 'ri-eye-off-line' : 'ri-eye-line'} text-gray-400 hover:text-gray-600 text-lg transition-colors`}></i>
                </button>
              </div>
            </div>

            {/* Mensaje de error */}
            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-3 flex items-center gap-3 animate-pulse">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <i className="ri-error-warning-line text-red-600 text-lg"></i>
                </div>
                <p className="text-sm font-medium text-red-700">{error}</p>
              </div>
            )}

            {/* Botón de ingreso */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 md:py-4 rounded-xl text-sm md:text-base font-bold text-white shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              style={{ 
                background: isLoading 
                  ? 'linear-gradient(90deg, #B8941A, #D4A017)' 
                  : 'linear-gradient(90deg, #F0C040, #D4A017)',
                color: '#071544'
              }}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-3 border-current border-t-transparent rounded-full animate-spin"></div>
                  <span>Verificando...</span>
                </>
              ) : (
                <>
                  <i className="ri-login-box-line text-lg"></i>
                  <span>Ingresar al Sistema</span>
                </>
              )}
            </button>
          </form>

          {/* Información adicional */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs text-center text-gray-500">
              Sistema exclusivo para personal autorizado
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-white/60">
            © 2024 I.E.P. "Blas Pascal" - Todos los derechos reservados
          </p>
        </div>
      </div>
    </div>
  );
}