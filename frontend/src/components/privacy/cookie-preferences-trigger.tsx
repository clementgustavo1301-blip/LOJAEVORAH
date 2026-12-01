'use client';

import React from 'react';
import { openCookiePreferencesModal } from '@/lib/cookie-consent';

interface CookiePreferencesTriggerProps {
  className?: string;
  label?: string;
}

export function CookiePreferencesTrigger({
  className = 'hover:text-brand-text transition-colors text-left',
  label = 'Preferências de Cookies',
}: CookiePreferencesTriggerProps) {
  return (
    <button
      type="button"
      onClick={() => openCookiePreferencesModal()}
      className={className}
    >
      {label}
    </button>
  );
}
