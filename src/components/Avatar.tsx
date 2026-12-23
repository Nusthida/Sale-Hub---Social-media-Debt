import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ src, name, className = 'w-10 h-10 rounded-full' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const initials = name
      .trim()
      .split(/\s+/)
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    return (
      <div
        className={`${className} bg-[#002D63] text-white flex items-center justify-center font-semibold text-xs shrink-0 select-none`}
        aria-label={name}
      >
        {initials || 'SH'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover object-top bg-slate-100 shrink-0`}
    />
  );
};
