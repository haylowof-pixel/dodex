import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/** Illustration d'un guide. Si elle ne charge pas, on le dit au lieu de montrer une autre image. */
export function GuideImage({ src, alt, onOpen }: { src: string; alt: string; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <button
        type="button"
        className="gany-img-missing"
        title="Réessayer de charger l'image"
        onClick={(e) => {
          e.stopPropagation();
          setFailed(false);
        }}
      >
        <ImageOff size={14} /> Image indisponible · Réessayer
      </button>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      data-guide-image=""
      className="gany-embed-img"
      onError={() => setFailed(true)}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    />
  );
}
