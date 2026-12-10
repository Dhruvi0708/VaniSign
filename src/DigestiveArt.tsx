export function DigestiveArt() {
  return (
    <svg
      className="svg-defs"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <g id="mouth">
          <circle cx="100" cy="39" r="26" fill="#ffdac7" />
          <path d="M88 41q12 17 24 0Z" fill="#a73763" />
          <path
            d="M91 32h1m16 0h1"
            stroke="#372753"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
        <path
          id="pipe"
          d="M100 65C98 87 102 101 118 116"
          fill="none"
          stroke="#f29b84"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          id="stomach"
          d="M118 113c19-10 52 3 47 25-4 20-28 32-48 23-12-5-15-16-9-27 4-7 13-11 10-21Z"
          fill="#ef7659"
        />
        <g id="small">
          <rect x="67" y="177" width="98" height="56" rx="15" fill="#fff0bb" />
          <path
            d="M77 189q12-12 25 0t25 0t26 0M77 205q12-12 25 0t25 0t26 0M77 220q12-12 25 0t25 0t26 0"
            fill="none"
            stroke="#ce8526"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
        <path
          id="large"
          d="M114 267v-17H68q-17 0-17-17v-59q0-15 15-15h102q18 0 18 18v57q0 16-17 16h-33"
          fill="none"
          stroke="#389d8e"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g id="digestive-art">
          <path
            d="M70 78q-36 10-46 45L13 265q107 35 214 0l-12-142q-11-35-47-45Z"
            fill="#ebe4ff"
          />
          <use href="#large" />
          <use href="#small" />
          <use href="#pipe" />
          <use href="#stomach" />
          <use href="#mouth" />
        </g>
      </defs>
    </svg>
  );
}
