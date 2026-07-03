import React from 'react';

export default function AnubisLogo({ className = "w-8 h-8", color = "currentColor" }: { className?: string, color?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Cabeça do Chacal (Geométrica) */}
      <path 
        d="M 5 50 
           L 15 65 
           L 35 55 
           L 45 90 
           L 70 65 
           L 95 45 
           L 70 35 
           L 75 5 
           L 55 30 
           L 40 15 
           L 35 35 
           Z" 
        stroke={color} 
        strokeWidth="6" 
        strokeLinejoin="round" 
        strokeLinecap="round"
      />
      {/* Linhas Internas Geométricas */}
      <path 
        d="M 35 55 L 50 45 L 70 65" 
        stroke={color} 
        strokeWidth="4" 
        strokeLinejoin="round" 
        strokeLinecap="round"
      />
      <path 
        d="M 55 30 L 50 45 L 35 35" 
        stroke={color} 
        strokeWidth="4" 
        strokeLinejoin="round" 
        strokeLinecap="round"
      />
      {/* Olho do Chacal */}
      <path 
        d="M 40 45 L 45 42 L 48 45" 
        stroke={color} 
        strokeWidth="4" 
        strokeLinejoin="round" 
        strokeLinecap="round"
      />
    </svg>
  );
}
