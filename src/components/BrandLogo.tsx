type BrandLogoProps = {
  className?: string;
};

/** The supplied artwork is kept intact, including its background and lettering. */
export function BrandLogo({ className = "" }: BrandLogoProps) {
  return <img className={className} src="/assets/shashlik-like-approved-logo.png" width="1254" height="1254" alt="ШашлычОК · Шашлык Лайк" decoding="async" />;
}

/** The compact assets retain the complete supplied artwork and its transparency. */
export function EditionLogo({ winter }: { winter: boolean }) {
  const file = winter ? "shashlik-like-new-logo-christmas.png" : "shashlik-like-new-logo.png";
  return <img src={`/assets/${file}`} width="56" height="56" alt="Шашлык Лайк" decoding="async" />;
}
