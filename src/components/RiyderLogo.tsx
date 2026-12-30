import { useEffect, useState } from 'react';

const logoAssets = import.meta.glob<string>('../assets/riyder-logo.{png,webp,svg}', {
  eager: true,
  import: 'default',
});

const LOGO_SRC =
  logoAssets['../assets/riyder-logo.png'] ||
  logoAssets['../assets/riyder-logo.webp'] ||
  logoAssets['../assets/riyder-logo.svg'] ||
  '';

export interface RiyderLogoProps {
  className?: string;
  height?: number;
  variant?: 'light' | 'blue';
}

export default function RiyderLogo({
  className,
  height = 28,
  variant = 'light',
}: RiyderLogoProps) {
  const [aspectRatio, setAspectRatio] = useState<number>(218 / 74);

  useEffect(() => {
    if (!LOGO_SRC) return;
    let ignore = false;
    const img = new Image();
    img.onload = () => {
      if (!ignore && img.naturalWidth && img.naturalHeight) {
        setAspectRatio(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = LOGO_SRC;

    return () => {
      ignore = true;
    };
  }, []);

  if (variant === 'blue') {
    return (
      <span
        role="img"
        aria-label="riyder"
        className={className}
        style={{
          display: 'block',
          height: `${height}px`,
          width: `${Math.round(height * aspectRatio)}px`,
          backgroundColor: 'var(--primary-blue)',
          WebkitMaskImage: `url(${LOGO_SRC})`,
          maskImage: `url(${LOGO_SRC})`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskPosition: 'left center',
          maskPosition: 'left center',
        }}
      />
    );
  }

  return (
    <img
      src={LOGO_SRC}
      alt="riyder"
      className={className}
      style={{ height: `${height}px`, width: 'auto', display: 'block' }}
    />
  );
}
