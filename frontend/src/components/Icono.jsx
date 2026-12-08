import { ICONOS } from '../lib/iconos.js';

export default function Icono({ nombre, tamano = 18, className = '' }) {
  return (
    <svg
      className={`icono ${className}`}
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONOS[nombre] ?? '' }}
    />
  );
}
