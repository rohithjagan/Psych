// src/components/NetworkWarning.jsx
// Floating network quality banner — shown only when connection drops below 4G.

import React from 'react';
import { useNetworkMonitor } from '../hooks/useNetworkMonitor';
import { Wifi, WifiOff } from 'lucide-react';

const BAR_COLORS = (level, i) =>
  i < level ? '#ffffff' : 'rgba(255,255,255,0.3)';

export default function NetworkWarning() {
  const { label, color, level, effectiveType } = useNetworkMonitor();

  // Don't render at all on a healthy 4G connection
  if (level >= 4) return null;

  const Icon = level === 0 ? WifiOff : Wifi;

  return (
    <div
      style={{
        position: 'fixed', bottom: '80px', left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        background: color,
        color: '#fff',
        padding: '10px 20px',
        borderRadius: '100px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        fontSize: '13px',
        fontWeight: 700,
        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
        animation: 'slideUp 0.3s ease',
        userSelect: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      <Icon size={16} />

      {/* Signal bars */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '14px' }}>
        {[1, 2, 3, 4].map(i => (
          <div key={i} style={{
            width: '4px',
            height: `${4 + i * 2.5}px`,
            background: BAR_COLORS(level, i),
            borderRadius: '2px',
            transition: 'background 0.3s',
          }} />
        ))}
      </div>

      Network: <strong>{label}</strong>
      {level === 0
        ? ' — Assessment paused. Reconnect to continue.'
        : ` — Your connection is weak. Results may be affected.`}
    </div>
  );
}
