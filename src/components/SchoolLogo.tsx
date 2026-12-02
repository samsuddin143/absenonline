import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface SchoolLogoProps {
  src?: string;
  alt: string;
  className?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({ src, alt, className = 'w-12 h-12' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} rounded-lg bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0`}
        aria-label={alt}
      >
        <GraduationCap className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
};
