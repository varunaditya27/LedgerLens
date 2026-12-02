const base = { width: 18, height: 18, viewBox: "0 0 18 18", fill: "currentColor" } as const;
export const Play = () => (<svg {...base} aria-hidden="true"><path d="M4 2.5 15 9 4 15.5z" /></svg>);
export const Pause = () => (<svg {...base} aria-hidden="true"><path d="M3.5 2.5h4v13h-4zM10.5 2.5h4v13h-4z" /></svg>);
export const Back = () => (<svg {...base} aria-hidden="true"><path d="M3 2.5h2.2v13H3zM15 2.5 6.5 9 15 15.5z" /></svg>);
export const Forward = () => (<svg {...base} aria-hidden="true"><path d="M12.8 2.5H15v13h-2.2zM3 2.5 11.5 9 3 15.5z" /></svg>);
export const Replay = () => (<svg {...base} aria-hidden="true"><path d="M9 3a6 6 0 1 1-5.7 7.9l1.9-.6A4 4 0 1 0 6 6l2 2H2V2l2 2A6 6 0 0 1 9 3z" /></svg>);
export const Shuffle = () => (<svg width={18} height={18} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path d="M2 5h3c3 0 5 8 8 8h3M2 13h3c1.500 0 2.600-1.600 3.600-3.200M16 5h-3c-1.500 0-2.600 1.200-3.600 2.800" /><path d="M14 3l2 2-2 2M14 11l2 2-2 2" /></svg>);
