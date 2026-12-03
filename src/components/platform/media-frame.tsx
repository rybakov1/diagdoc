"use client";

import { useState } from "react";
import Image from "next/image";
import { Cable, Wrench } from "lucide-react";

const frameIcons = { scanner: Cable, check: Wrench };

type Props = {
  kind: keyof typeof frameIcons;
  className?: string;
  source?: { src: string; alt: string; width: number; height: number };
};

export function MediaFrame({ kind, className = "", source }: Props) {
  const [failedSource, setFailedSource] = useState<string>();
  const Icon = frameIcons[kind];

  return (
    <div className={`media-frame ${className}`}>
      {source && failedSource !== source.src
        ? <Image {...source} onError={() => setFailedSource(source.src)} />
        : <Icon size={42} strokeWidth={1.4} aria-hidden="true" />}
    </div>
  );
}
