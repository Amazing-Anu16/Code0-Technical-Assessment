export default function BrandLogo({ size = 32, dark = false, showWordmark = true }) {
  return (
    <div className={`brand-logo ${dark ? 'brand-logo--dark' : ''}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="10" fill={dark ? '#6366f1' : '#4f46e5'} />
        <path
          d="M12.5 13L8.5 18L12.5 23"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23.5 13L27.5 18L23.5 23"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.8 11.2L16.2 24.8"
          stroke="#c7d2fe"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="brand-wordmark">
          Dev<span>Track</span>
        </span>
      )}
    </div>
  );
}
