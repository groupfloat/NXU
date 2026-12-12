/** Ícones do painel: traço 1.5, 20×20, herdam a cor do texto. */
type P = React.SVGProps<SVGSVGElement>;

const base = (props: P) => ({
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...props,
});

export const IHome = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
  </svg>
);
export const IBox = (p: P) => (
  <svg {...base(p)}>
    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
    <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
  </svg>
);
export const IList = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M8 9h8M8 12.5h8M8 16h5" />
  </svg>
);
export const IBoard = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M9.5 4v16M14.5 4v16" />
  </svg>
);
export const IImage = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <circle cx="9.5" cy="9.5" r="1.5" />
    <path d="m4.5 17 4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5" />
  </svg>
);
export const ISlides = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="5" width="18" height="12" rx="2.5" />
    <path d="m3.5 14 4.5-4 3.5 3 3-2.5 6 4.5" />
    <circle cx="9" cy="20" r="0.6" />
    <circle cx="12" cy="20" r="0.6" />
    <circle cx="15" cy="20" r="0.6" />
  </svg>
);
export const IUsers = (p: P) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8.5" r="3" />
    <path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
    <circle cx="16.5" cy="9" r="2.3" />
    <path d="M16 14.6c2.3 0 4 1.3 4.5 3.9" />
  </svg>
);
export const IStore = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 9.5 6 4.5h12l1.5 5" />
    <path d="M4.5 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0" />
    <path d="M5.5 11.5V20h13v-8.5M10 20v-4.5h4V20" />
  </svg>
);
export const ISearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="6" />
    <path d="m20 20-4.2-4.2" />
  </svg>
);
export const IPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IDots = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="5.5" r=".9" fill="currentColor" />
    <circle cx="12" cy="12" r=".9" fill="currentColor" />
    <circle cx="12" cy="18.5" r=".9" fill="currentColor" />
  </svg>
);
export const IGrip = (p: P) => (
  <svg {...base(p)}>
    {[8, 12, 16].map((y) => (
      <g key={y}>
        <circle cx="9.5" cy={y} r=".9" fill="currentColor" />
        <circle cx="14.5" cy={y} r=".9" fill="currentColor" />
      </g>
    ))}
  </svg>
);
export const IChevron = (p: P) => (
  <svg {...base(p)}>
    <path d="m7 10 5 5 5-5" />
  </svg>
);
export const ISort = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h10M4 12h7M4 17h4M17 6v12m0 0-3-3m3 3 3-3" />
  </svg>
);
export const ICollapse = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 5v14M19 12H9m0 0 4-4m-4 4 4 4" />
  </svg>
);
export const IBolt = (p: P) => (
  <svg {...base(p)}>
    <path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z" />
  </svg>
);
export const ICheckSquare = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
);
export const IAlert = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4.5M12 16h.01" />
  </svg>
);
export const ITag = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12.5V5a1 1 0 0 1 1-1h7.5L20 11.5 12.5 19z" />
    <circle cx="8.5" cy="8.5" r="1.2" />
  </svg>
);
export const IExternal = (p: P) => (
  <svg {...base(p)}>
    <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" />
  </svg>
);
export const IUpload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 15V4m0 0-4 4m4-4 4 4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
  </svg>
);
export const ITrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 11v5M13.5 11v5" />
  </svg>
);
export const IStar = (p: P) => (
  <svg {...base(p)}>
    <path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" />
  </svg>
);
export const IArrowLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="M19 12H5m0 0 6-6m-6 6 6 6" />
  </svg>
);
export const ILogout = (p: P) => (
  <svg {...base(p)}>
    <path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10" />
  </svg>
);
export const IMenu = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
