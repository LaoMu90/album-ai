import React from 'react';
import { DecorOrnamentType } from '../types/album';

interface DecorSvgProps {
  type: DecorOrnamentType;
  color: string;
  className?: string;
}

export const DecorSvg: React.FC<DecorSvgProps> = ({ type, color, className = 'w-full h-full' }) => {
  switch (type) {
    case 'double-frame':
      return (
        <svg viewBox="0 0 200 260" preserveAspectRatio="none" className={className} fill="none">
          <rect x="2" y="2" width="196" height="256" stroke={color} strokeWidth="1.2" />
          <rect x="8" y="8" width="184" height="244" stroke={color} strokeWidth="0.7" strokeOpacity="0.8" />
        </svg>
      );
    case 'corner-brackets':
      return (
        <svg viewBox="0 0 200 260" preserveAspectRatio="none" className={className} fill="none">
          <path d="M 2 32 L 2 2 L 32 2" stroke={color} strokeWidth="1.8" />
          <path d="M 168 2 L 198 2 L 198 32" stroke={color} strokeWidth="1.8" />
          <path d="M 2 228 L 2 258 L 32 258" stroke={color} strokeWidth="1.8" />
          <path d="M 168 258 L 198 258 L 198 228" stroke={color} strokeWidth="1.8" />
        </svg>
      );
    case 'arch-outline':
      return (
        <svg viewBox="0 0 200 280" preserveAspectRatio="none" className={className} fill="none">
          <path
            d="M 4 276 L 4 100 A 96 96 0 0 1 196 100 L 196 276 Z"
            stroke={color}
            strokeWidth="1.5"
          />
          <path
            d="M 11 269 L 11 100 A 89 89 0 0 1 189 100 L 189 269 Z"
            stroke={color}
            strokeWidth="0.7"
            strokeOpacity="0.7"
          />
        </svg>
      );
    case 'minimal-line':
      return (
        <svg viewBox="0 0 240 20" className={className} fill="none">
          <line x1="4" y1="10" x2="108" y2="10" stroke={color} strokeWidth="1.1" />
          <rect
            x="116"
            y="6"
            width="8"
            height="8"
            transform="rotate(45 120 10)"
            stroke={color}
            strokeWidth="1.1"
          />
          <line x1="132" y1="10" x2="236" y2="10" stroke={color} strokeWidth="1.1" />
        </svg>
      );
    case 'botanical-sprig':
      return (
        <svg viewBox="0 0 160 80" className={className} fill="none">
          <path
            d="M 18 56 Q 78 24 142 30"
            stroke={color}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M 42 46 C 36 30, 52 24, 58 38 C 52 44, 46 46, 42 46 Z"
            stroke={color}
            strokeWidth="1.1"
          />
          <path
            d="M 68 37 C 64 20, 82 14, 86 29 C 80 35, 74 37, 68 37 Z"
            stroke={color}
            strokeWidth="1.1"
          />
          <path
            d="M 98 31 C 98 16, 116 14, 116 28 C 110 32, 104 32, 98 31 Z"
            stroke={color}
            strokeWidth="1.1"
          />
          <path
            d="M 56 44 C 66 56, 82 54, 78 40 C 70 39, 62 41, 56 44 Z"
            stroke={color}
            strokeWidth="1.1"
          />
          <path
            d="M 88 34 C 98 48, 114 48, 110 34 C 102 32, 94 33, 88 34 Z"
            stroke={color}
            strokeWidth="1.1"
          />
        </svg>
      );
    case 'seal-ring':
      return (
        <svg viewBox="0 0 120 120" className={className} fill="none">
          <circle cx="60" cy="60" r="54" stroke={color} strokeWidth="1.2" />
          <circle cx="60" cy="60" r="48" stroke={color} strokeWidth="0.7" strokeDasharray="3 3" />
          <text
            x="60"
            y="57"
            textAnchor="middle"
            fill={color}
            fontSize="11"
            fontFamily="Cormorant Garamond, Georgia, serif"
            letterSpacing="3"
          >
            FOREVER
          </text>
          <text
            x="60"
            y="72"
            textAnchor="middle"
            fill={color}
            fontSize="8"
            fontFamily="Plus Jakarta Sans, sans-serif"
            letterSpacing="2.5"
          >
            EST · 2026
          </text>
        </svg>
      );
    case 'heart-minimal':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <path
            d="M 40 66 C 40 66 12 48 12 29 C 12 19 20 13 28 13 C 34 13 38 17 40 21 C 42 17 46 13 52 13 C 60 13 68 19 68 29 C 68 48 40 66 40 66 Z"
            stroke={color}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'film-border':
      return (
        <svg viewBox="0 0 220 260" preserveAspectRatio="none" className={className} fill="none">
          <rect x="2" y="2" width="216" height="256" stroke={color} strokeWidth="2.5" />
          <rect x="18" y="10" width="184" height="240" stroke={color} strokeWidth="1" />
          {[22, 54, 86, 118, 150, 182, 214].map((y) => (
            <React.Fragment key={y}>
              <rect x="6" y={y} width="8" height="14" rx="1.5" fill={color} fillOpacity="0.8" />
              <rect x="206" y={y} width="8" height="14" rx="1.5" fill={color} fillOpacity="0.8" />
            </React.Fragment>
          ))}
        </svg>
      );
  }
};
