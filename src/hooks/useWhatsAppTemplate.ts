import { useLocalStorage } from './useLocalStorage';

const DEFAULT_TEMPLATE =
  'Estimado padre/madre, le informamos que su hijo(a) [Nombre del Alumno] del grado [Grado y Sección] registró su asistencia el día [Fecha] a las [Hora] en estado: [Estado].';

const STORAGE_KEY = 'school_whatsapp_template';

export function useWhatsAppTemplate() {
  const [template, setTemplate] = useLocalStorage<string>(STORAGE_KEY, DEFAULT_TEMPLATE);

  return { template, setTemplate };
}