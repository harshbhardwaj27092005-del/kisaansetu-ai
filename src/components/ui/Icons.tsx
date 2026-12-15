import React from 'react';

export interface IconProps {
  active?: boolean;
  className?: string;
}

export function DashboardIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="1.5" />
        <rect x="13" y="3" width="8" height="8" rx="1.5" />
        <rect x="3" y="13" width="8" height="8" rx="1.5" />
        <rect x="13" y="13" width="8" height="8" rx="1.5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="8" height="8" rx="1.5" />
      <rect x="13" y="3" width="8" height="8" rx="1.5" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" />
    </svg>
  );
}

export function WeatherIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M6.5 19h11a4.5 4.5 0 0 0 .9-8.91A5.5 5.5 0 0 0 7.7 8.56 4 4 0 0 0 6.5 19Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6.5 19h11a4.5 4.5 0 0 0 .9-8.91A5.5 5.5 0 0 0 7.7 8.56 4 4 0 0 0 6.5 19Z" />
    </svg>
  );
}

export function MandiIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M4 19h16a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1V4a1 1 0 1 1 2 0v15Zm3-3.5 3.8-4.2 3.1 2.5L18.4 9H16a1 1 0 1 1 0-2h5a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-2.2l-5.3 5.9a1 1 0 0 1-1.36.12l-3.14-2.54-2.7 3A1 1 0 0 1 7 15.5Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 3v17h18" />
      <path d="m7 15 4-4 3 2.5L20 7" />
      <path d="M16 7h4v4" />
    </svg>
  );
}

export function StorageIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2.5 2.5 7.2a1 1 0 0 0-.5.87V20a1 1 0 0 0 1 1h3.5v-8.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1V21H21a1 1 0 0 0 1-1V8.07a1 1 0 0 0-.5-.87L12 2.5ZM8.5 14v2h7v-2h-7Zm0 4v3h7v-3h-7Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 8.35V20a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8.35a1 1 0 0 1 .56-.9l9-4.35a1 1 0 0 1 .88 0l9 4.35a1 1 0 0 1 .56.9Z" />
      <path d="M7 21v-8h10v8" />
      <path d="M7 17h10" />
    </svg>
  );
}

export function MarketIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M4.2 3h15.6a1 1 0 0 1 .95.68l1.2 3.6A3.2 3.2 0 0 1 19 11a3.2 3.2 0 0 1-2.5-1.2A3.2 3.2 0 0 1 14 11a3.2 3.2 0 0 1-2.5-1.2A3.2 3.2 0 0 1 9 11a3.2 3.2 0 0 1-2.5-1.2A3.2 3.2 0 0 1 4 11a3.2 3.2 0 0 1-2.95-3.72l1.2-3.6A1 1 0 0 1 4.2 3ZM4 12.6V20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7.4a4.9 4.9 0 0 1-3-.6 4.8 4.8 0 0 1-5 0 4.8 4.8 0 0 1-5 0 4.9 4.9 0 0 1-3 .6Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 9l1.5-5h15L21 9" />
      <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
    </svg>
  );
}

export function MicIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10a1 1 0 1 1 2 0 5 5 0 0 0 10 0 1 1 0 1 1 2 0 7 7 0 0 1-6 6.93V20h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.07A7 7 0 0 1 5 10Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 17v4M8 21h8" />
    </svg>
  );
}

export function OfflineIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 18a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-4.95-2.83a1 1 0 0 1 0-1.41 7 7 0 0 1 9.9 0 1 1 0 1 1-1.42 1.41 5 5 0 0 0-7.06 0 1 1 0 0 1-1.42 0Zm-3.54-3.53a1 1 0 0 1 0-1.42 12 12 0 0 1 16.98 0 1 1 0 1 1-1.42 1.42 10 10 0 0 0-14.14 0 1 1 0 0 1-1.42 0Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <circle cx="12" cy="20" r="1" fill="currentColor" />
    </svg>
  );
}

export function AccountIcon({ active = false, className = 'h-5 w-5' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20a8 8 0 0 1 16 0v1H4v-1Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  );
}

export function CheckCircleSvg({ active = false, className = 'h-4 w-4' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.7 8.3-5.2 5.2a1 1 0 0 1-1.4 0l-2.3-2.3a1 1 0 1 1 1.4-1.4l1.6 1.6 4.5-4.5a1 1 0 1 1 1.4 1.4Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  );
}

export function AlertSvg({ active = false, className = 'h-4 w-4' }: IconProps) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2 2 20h20L12 2Zm-1 7h2v5h-2V9Zm0 7h2v2h-2v-2Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 9v5M12 17.5h.01" />
    </svg>
  );
}
