/**
 * Resolves static files in `public/` using Vite's `import.meta.env.BASE_URL`
 * ('/' in dev preview, '/portfolio/' in production build for GitHub Pages).
 */
export function mediaUrl(path: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.replace(/^\/+/, '')}`;
}

export const BRAND_ASSETS = {
  logo: mediaUrl('assets/images/pato-creando-ia-content-v4.png'),
  favicon: mediaUrl('assets/favicon.svg'),
} as const;

export const HERO_REEL = {
  id: 'hero-showreel',
  src: mediaUrl('assets/videos/hero-patocreando.mp4'),
  poster: mediaUrl('assets/images/hero-patocreando-poster.jpg'),
  ariaLabel: 'Showreel 2026 de Pato Creando en formato 9:16',
} as const;

export const SILO_OPENINGS = {
  A: {
    src: mediaUrl('assets/videos/silo-campana-producto-recortado.mp4'),
    poster: mediaUrl('assets/images/silo-campana-producto-recortado.webp'),
    ariaLabel: 'Anuncio de producto SILO Perfumería, Apertura A',
  },
  B: {
    src: mediaUrl('assets/videos/silo-campana-producto.mp4'),
    poster: mediaUrl('assets/images/silo-campana-producto.jpg'),
    ariaLabel: 'Anuncio de producto SILO Perfumería, Apertura B',
  },
} as const;

export interface ReelItem {
  id: string;
  src: string;
  poster: string;
  ariaLabel: string;
}

/**
 * Pure 9:16 gallery reels (Club del Cóctel is intentionally excluded here
 * and lives exclusively inside #case-club).
 */
export const GALLERY_REELS: readonly ReelItem[] = [
  {
    id: 'mariana-ugc',
    src: mediaUrl('assets/videos/mariana-omelette-ugc.mp4'),
    poster: mediaUrl('assets/images/mariana-omelette-ugc.webp'),
    ariaLabel: 'Anuncio UGC de cocina con Mariana',
  },
  {
    id: 'producto-web',
    src: mediaUrl('assets/videos/producto_WEB.mp4'),
    poster: mediaUrl('assets/images/producto_WEB.webp'),
    ariaLabel: 'Video de producto 9:16 con envase fiel',
  },
  {
    id: 'silo-presentacion',
    src: mediaUrl('assets/videos/silo-ugc-sin-subtitulos.mp4'),
    poster: mediaUrl('assets/images/silo-ugc-sin-subtitulos.webp'),
    ariaLabel: 'Presentación de producto SILO en cámara',
  },
  {
    id: 'ugc-beauty',
    src: mediaUrl('assets/videos/ugc-beauty.mp4'),
    poster: mediaUrl('assets/images/ugc-beauty.webp'),
    ariaLabel: 'Video UGC de belleza con diálogo a cámara',
  },
  {
    id: 'hyperreal-portrait',
    src: mediaUrl('assets/videos/hyperreal-portrait.mp4'),
    poster: mediaUrl('assets/images/hyperreal-portrait.webp'),
    ariaLabel: 'Reel de retrato a cámara 9:16',
  },
];

export const CLUB_CASE_MEDIA = {
  proposal: {
    characterSheet: mediaUrl('assets/cases/club-del-coctel-01/character-sheet.webp'),
    kitchenAnchor: mediaUrl('assets/cases/club-del-coctel-01/kitchen-anchor.webp'),
  },
  production: {
    id: 'club-stage-production',
    src: mediaUrl('assets/cases/club-del-coctel-01/generated-scene.mp4'),
    poster: mediaUrl('assets/cases/club-del-coctel-01/kitchen-anchor.webp'),
    ariaLabel: 'Club del Cóctel: etapa de producción en video 9:16',
  },
  edit: {
    shot01: mediaUrl('assets/cases/club-del-coctel-01/edit-shot-01.webp'),
    shot03: mediaUrl('assets/cases/club-del-coctel-01/edit-shot-03.webp'),
  },
  final: {
    id: 'club-stage-final',
    src: mediaUrl('assets/videos/club-del-coctel.mp4'),
    poster: mediaUrl('assets/cases/club-del-coctel-01/kitchen-anchor.webp'),
    ariaLabel: 'Club del Cóctel: reel final 9:16 con audio original',
  },
} as const;
