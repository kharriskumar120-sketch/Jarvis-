import React from 'react';

interface Props {
  className?: string;
}

/**
 * Centered J.A.R.V.I.S. holographic emblem framed seamlessly on a pure dark backdrop.
 */
export const JarvisSparkleIcon: React.FC<Props> = ({ className = 'w-7 h-7' }) => {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-[#0b0e14] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <img
        src="/assets/aistudio/1797161759128_39e4b07f.png"
        alt="Jarvis"
        className="w-full h-full object-cover object-center scale-[1.22] jarvis-orb-mask pointer-events-none select-none"
      />
    </span>
  );
};
