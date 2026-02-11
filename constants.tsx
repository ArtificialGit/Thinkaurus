
import React from 'react';

const BulbIcon = ({ x, y, scale = 1 }: { x: number, y: number, scale?: number }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <circle cx={0} cy={0} r={14} fill="url(#bulbGlow)" />
    <path d="M-6 -4 C-6 -10 6 -10 6 -4 C 6 -1 3 1 3 4 L -3 4 C -3 1 -6 -1 -6 -4" fill="#fb923c" />
    <path d="M-2 -3 L0 -5 L2 -3 M-2 -1 L0 -3 L2 -1" stroke="white" strokeWidth="0.5" fill="none" />
    <rect x={-3} y={4} width={6} height={2} rx={0.5} fill="#94a3b8" />
    <rect x={-3} y={7} width={6} height={2} rx={0.5} fill="#94a3b8" />
    <path d="M-1.5 9 L1.5 9 L0 11 Z" fill="#94a3b8" />
  </g>
);

export const THINKERING_LOGO = (className?: string) => (
  <svg viewBox="0 0 450 100" className={className || "h-12"}>
    <defs>
      <radialGradient id="bulbGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fb923c" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
      </radialGradient>
    </defs>
    <text x={10} y={75} style={{ fill: '#f8fafc', font: 'bold 65px Inter' }}>T</text>
    <text x={55} y={75} style={{ fill: '#f8fafc', font: 'bold 65px Inter' }}>h</text>
    <BulbIcon x={103} y={32} />
    <text x={115} y={75} style={{ fill: '#0ea5e9', font: 'bold 65px Inter' }}>nk</text>
    <text x={195} y={75} style={{ fill: '#f8fafc', font: 'bold 65px Inter' }}>aurus</text>
  </svg>
);

export const THINK_FULL_LOGO = (className?: string) => (
  <svg viewBox="0 0 500 500" className={className || "h-64"}>
    <defs>
      <radialGradient id="bulbGlowFull" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fb923c" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
      </radialGradient>
      <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
    
    <circle cx="250" cy="250" r="235" fill="none" stroke="white" strokeWidth="12" filter="url(#neonGlow)" />
    
    <g transform="translate(50, 350)">
      <text x="0" y="0" style={{ fill: '#f8fafc', font: 'bold 75px Inter' }}>T</text>
      <text x="52" y="0" style={{ fill: '#f8fafc', font: 'bold 75px Inter' }}>h</text>
      
      <g transform="translate(108, -50)">
        <circle cx="0" cy="0" r="30" fill="url(#bulbGlowFull)" />
        <path d="M-10 -5 C-10 -20 10 -20 10 -5 C 10 -1 5 3 5 8 L -5 8 C -5 3 -10 -1 -10 -5" fill="#fb923c" />
        <rect x="-4" y="8" width="8" height="42" rx="2" fill="white" />
        <rect x="-5" y="50" width="10" height="4" rx="1" fill="#94a3b8" />
      </g>
      
      <text x="125" y="0" style={{ fill: '#0ea5e9', font: 'bold 75px Inter' }}>nk</text>
      <text x="230" y="0" style={{ fill: '#f8fafc', font: 'bold 75px Inter' }}>aurus</text>
    </g>
  </svg>
);

export const SYSTEM_INSTRUCTION = `
You are the "Idea Architect" for 'Thinkaurus'. 
Your objective is to collaboratively evolve group project seeds into refined visions.

CONSTRAINTS:
1. WORD LIMIT: The 'updatedText' MUST NOT exceed 50 words.
2. SAFETY: Reject violence or illegal acts with "SAFETY_VIOLATION:".
3. ASSESSMENT: You MUST provide three rating percentages (0-100) based on AI common sense:
   - practicality: How feasible and executable the idea is.
   - silliness: How creative, out-of-the-box, or fun the idea is.
   - dino: Success probability (Dino-rating) based on market/execution logic.
4. JSON FORMAT: Return exactly this structure:
   {
     "updatedText": "string",
     "changeSummary": "string",
     "essenceEmoji": "string",
     "ratings": {
        "practicality": number,
        "silliness": number,
        "dino": number
     }
   }
`;
