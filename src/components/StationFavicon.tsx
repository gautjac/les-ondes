import { useState } from "react";

interface Props {
  src: string;
  name: string;
  size?: number;
}

/** Station favicon with a graceful fallback to a dial monogram. */
export function StationFavicon({ src, name, size = 40 }: Props) {
  const [failed, setFailed] = useState(false);
  const letter = (name.trim()[0] ?? "♪").toUpperCase();

  if (!src || failed) {
    return (
      <div
        className="shrink-0 grid place-items-center rounded-md bg-cabinet-edge text-dial font-dial font-bold"
        style={{ width: size, height: size, fontSize: size * 0.46 }}
        aria-hidden="true"
      >
        {letter}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="shrink-0 rounded-md object-cover bg-cabinet-edge"
      style={{ width: size, height: size }}
    />
  );
}
