import { useState, type FormEvent } from 'react';
import type { AddDriverFormValues } from './util';

export interface AddDriverModalProps {
  onClose: () => void;
  onSubmit: (values: AddDriverFormValues) => Promise<void> | void;
}

export default function AddDriverModal({ onClose, onSubmit }: AddDriverModalProps) {
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError('Please fill in first name, last name, and email.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add driver. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="modal-container"
        style={{ maxWidth: '580px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modal-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.25rem 1.75rem',
          }}
        >
          <h2 className="modal-title" style={{ fontSize: '1.125rem', fontWeight: 500, margin: 0 }}>
            Add driver
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            style={{ color: '#111827', padding: '0.25rem' }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: '18px', height: '18px' }}
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="modal-divider"></div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="modal-content" style={{ padding: '1.5rem 1.75rem', gap: '1.25rem' }}>
            <p style={{ fontSize: '0.9rem', color: '#111827', margin: 0, lineHeight: 1.5 }}>
              We'll send them an invite to set up their password and complete onboarding.
            </p>

            <div className="form-row" style={{ marginBottom: 0 }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label htmlFor="driver-first-name">First Name</label>
                <input
                  id="driver-first-name"
                  type="text"
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={isSubmitting}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label htmlFor="driver-last-name">Last Name</label>
                <input
                  id="driver-last-name"
                  type="text"
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label htmlFor="driver-email">Email</label>
              <input
                id="driver-email"
                type="email"
                placeholder="driver@organisation.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                disabled={isSubmitting}
              />
            </div>

            {error && (
              <p className="form-error" style={{ margin: 0 }}>
                {error}
              </p>
            )}
          </div>

          <div className="modal-divider"></div>

          <div className="modal-footer" style={{ padding: '1.25rem 1.75rem' }}>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Adding...' : 'Add driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
