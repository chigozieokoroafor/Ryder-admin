import { useEffect, useRef, useState } from 'react';
import {
  getDriverMenuActions,
  type DriverActionType,
  type Rider,
} from './util';

export interface DriverActionsMenuProps {
  rider: Rider;
  isBusy?: boolean;
  onAction: (rider: Rider, action: DriverActionType) => void;
}

function renderActionIcon(type: DriverActionType) {
  switch (type) {
    case 'approve':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9"></circle>
          <circle cx="12" cy="10" r="2.5"></circle>
          <path d="M8 17c.9-1.8 2.3-2.5 4-2.5s3.1.7 4 2.5"></path>
          <polyline points="15.5 6.5 17 8 20.5 4.5"></polyline>
        </svg>
      );
    case 'reject':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="8.5" cy="7" r="4"></circle>
          <line x1="18" y1="8" x2="23" y2="13"></line>
          <line x1="23" y1="8" x2="18" y2="13"></line>
        </svg>
      );
    case 'ban':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9"></circle>
          <line x1="5.6" y1="5.6" x2="18.4" y2="18.4"></line>
        </svg>
      );
    case 'reinstate':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 4 23 10 17 10"></polyline>
          <polyline points="1 20 1 14 7 14"></polyline>
          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
        </svg>
      );
    case 'deactivate':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
      );
  }
}

export default function DriverActionsMenu({
  rider,
  isBusy = false,
  onAction,
}: DriverActionsMenuProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const actions = getDriverMenuActions(rider.status);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="driver-actions-wrap" ref={menuRef}>
      <button
        type="button"
        className="driver-actions-trigger"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Actions for ${rider.name}`}
        disabled={isBusy}
        onClick={(e) => {
          e.stopPropagation();
          if (isBusy) return;
          setIsOpen((prev) => !prev);
        }}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '16px', height: '16px' }}>
          <circle cx="5" cy="12" r="1.75"></circle>
          <circle cx="12" cy="12" r="1.75"></circle>
          <circle cx="19" cy="12" r="1.75"></circle>
        </svg>
      </button>

      {isOpen && (
        <div className="driver-actions-menu" role="menu">
          {actions.map((action) => (
            <button
              key={action.type}
              type="button"
              role="menuitem"
              disabled={action.disabled}
              className={`driver-action-item ${action.tone === 'danger' ? 'danger' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (action.disabled) return;
                setIsOpen(false);
                onAction(rider, action.type);
              }}
            >
              <span className="driver-action-icon">{renderActionIcon(action.type)}</span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
