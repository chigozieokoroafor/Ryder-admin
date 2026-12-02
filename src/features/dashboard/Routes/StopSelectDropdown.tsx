import { useEffect, useRef, useState } from 'react';
import type { RawBusStop } from './util';

export interface StopSelectDropdownProps {
  id: string;
  label: string;
  placeholder: string;
  stops: RawBusStop[];
  selectedUid: string;
  disabledUid?: string;
  onSelect: (stop: RawBusStop) => void;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error?: string;
  onLoadMore: () => void;
  onRetry: () => void;
}

export default function StopSelectDropdown({
  id,
  label,
  placeholder,
  stops,
  selectedUid,
  disabledUid,
  onSelect,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  onLoadMore,
  onRetry,
}: StopSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const selectedStop = stops.find((stop) => stop.uid === selectedUid) || null;

  // Close on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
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

  // Infinite scroll inside the open dropdown menu
  useEffect(() => {
    if (!isOpen || !hasMore) return;
    const sentinel = sentinelRef.current;
    const root = listRef.current;
    if (!sentinel || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { root, rootMargin: '80px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, hasMore, onLoadMore, stops.length]);

  return (
    <div className="stop-dropdown" ref={containerRef}>
      <label htmlFor={id} className="stop-dropdown-label">
        {label}
      </label>

      <button
        id={id}
        type="button"
        className={`stop-dropdown-trigger ${isOpen ? 'open' : ''} ${selectedStop ? 'has-value' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="stop-dropdown-value">
          {selectedStop ? selectedStop.name : placeholder}
        </span>
        <svg
          className={`stop-dropdown-chevron ${isOpen ? 'open' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {isOpen && (
        <div className="stop-dropdown-menu" role="listbox" aria-labelledby={id}>
          <div className="stop-dropdown-list" ref={listRef}>
            {isLoading && stops.length === 0 ? (
              <div className="stop-dropdown-status">Loading bus stops...</div>
            ) : error && stops.length === 0 ? (
              <div className="stop-dropdown-status stop-dropdown-error">
                <span>{error}</span>
                <button
                  type="button"
                  className="stop-dropdown-retry"
                  onClick={onRetry}
                >
                  Retry
                </button>
              </div>
            ) : stops.length === 0 ? (
              <div className="stop-dropdown-status">No bus stops available yet.</div>
            ) : (
              <>
                {stops.map((stop) => {
                  const isSelected = stop.uid === selectedUid;
                  const isDisabled = Boolean(disabledUid && stop.uid === disabledUid);

                  return (
                    <button
                      key={stop.uid}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={isDisabled}
                      className={`stop-dropdown-option ${isSelected ? 'selected' : ''} ${
                        isDisabled ? 'disabled' : ''
                      }`}
                      onClick={() => {
                        if (isDisabled) return;
                        onSelect(stop);
                        setIsOpen(false);
                      }}
                    >
                      <span className="stop-dropdown-option-name">{stop.name}</span>
                      {isSelected && (
                        <svg
                          className="stop-dropdown-check"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}

                {hasMore && (
                  <div ref={sentinelRef} className="stop-dropdown-status">
                    {isLoadingMore ? 'Loading more stops...' : ''}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
