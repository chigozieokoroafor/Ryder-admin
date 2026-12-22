import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  fetchBanksList,
  resolveBankAccount,
  saveBankAccount,
  type BankItem,
} from './util';

export interface BankModalProps {
  onSave: () => void;
}

export default function BankModal({ onSave }: BankModalProps) {
  const [banks, setBanks] = useState<BankItem[]>([]);
  const [isLoadingBanks, setIsLoadingBanks] = useState<boolean>(true);
  const [banksError, setBanksError] = useState<string>('');

  const [selectedBank, setSelectedBank] = useState<BankItem | null>(null);
  const [isBankDropdownOpen, setIsBankDropdownOpen] = useState<boolean>(false);
  const [bankSearch, setBankSearch] = useState<string>('');

  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountName, setAccountName] = useState<string>('');
  const [isResolvingAccount, setIsResolvingAccount] = useState<boolean>(false);
  const [resolveError, setResolveError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadBanks = async () => {
    setIsLoadingBanks(true);
    setBanksError('');
    try {
      const list = await fetchBanksList();
      setBanks(list);
    } catch (err) {
      setBanksError(err instanceof Error ? err.message : 'Unable to load banks list.');
    } finally {
      setIsLoadingBanks(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const run = async () => {
      setIsLoadingBanks(true);
      setBanksError('');
      try {
        const list = await fetchBanksList();
        if (!ignore) setBanks(list);
      } catch (err) {
        if (!ignore) {
          setBanksError(err instanceof Error ? err.message : 'Unable to load banks list.');
        }
      } finally {
        if (!ignore) setIsLoadingBanks(false);
      }
    };

    void run();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!isBankDropdownOpen) return;

    // Focus search input when opening the bank dropdown
    searchInputRef.current?.focus();

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsBankDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsBankDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBankDropdownOpen]);

  // Automatically resolve account name when a bank is chosen and 10 digits are entered
  useEffect(() => {
    if (!selectedBank?.bankCode || accountNumber.length !== 10) {
      setAccountName('');
      setResolveError('');
      setIsResolvingAccount(false);
      return;
    }

    let ignore = false;
    const bankCode = selectedBank.bankCode;

    const validateAccount = async () => {
      setIsResolvingAccount(true);
      setResolveError('');
      setAccountName('');
      try {
        const resolved = await resolveBankAccount(bankCode, accountNumber);
        if (!ignore) {
          setAccountName(resolved?.account_name || '');
        }
      } catch (err) {
        if (!ignore) {
          setAccountName('');
          setResolveError(
            err instanceof Error ? err.message : 'Unable to validate account number.'
          );
        }
      } finally {
        if (!ignore) setIsResolvingAccount(false);
      }
    };

    void validateAccount();
    return () => {
      ignore = true;
    };
  }, [selectedBank, accountNumber]);

  const filteredBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();
    if (!query) return banks;
    return banks.filter(
      (bank) =>
        bank.name.toLowerCase().includes(query) ||
        bank.bankCode.toLowerCase().includes(query)
    );
  }, [banks, bankSearch]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError('');

    if (!selectedBank?.bankCode) {
      setSaveError('Please select a bank.');
      return;
    }

    if (accountNumber.length !== 10) {
      setSaveError('Please enter a valid 10-digit account number.');
      return;
    }

    setIsSaving(true);
    try {
      await saveBankAccount(selectedBank.bankCode, accountNumber);
      onSave();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save bank account.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isBusy = isResolvingAccount || isSaving;

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div className="modal-header">
          <h2 className="modal-title">Organisation bank account</h2>
          <p className="modal-subtitle">Where your organisation's retained earnings will be paid</p>
        </div>

        <div className="modal-divider"></div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="modal-content" style={{ gap: '1.25rem' }}>
            <div className="stop-dropdown" ref={dropdownRef} style={{ marginBottom: 0 }}>
              <label htmlFor="bank-select-trigger" className="section-label" style={{ display: 'block' }}>
                Bank name
              </label>

              <button
                id="bank-select-trigger"
                type="button"
                className={`stop-dropdown-trigger ${isBankDropdownOpen ? 'open' : ''} ${
                  selectedBank ? 'has-value' : ''
                }`}
                aria-haspopup="listbox"
                aria-expanded={isBankDropdownOpen}
                disabled={isSaving}
                onClick={() => setIsBankDropdownOpen((prev) => !prev)}
              >
                <span className="stop-dropdown-value">
                  {selectedBank
                    ? selectedBank.name
                    : isLoadingBanks
                      ? 'Loading banks...'
                      : 'Select bank'}
                </span>
                <svg
                  className={`stop-dropdown-chevron ${isBankDropdownOpen ? 'open' : ''}`}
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

              {isBankDropdownOpen && (
                <div className="stop-dropdown-menu" role="listbox" aria-labelledby="bank-select-trigger">
                  <div className="bank-dropdown-search-wrap">
                    <input
                      ref={searchInputRef}
                      type="text"
                      className="bank-dropdown-search"
                      placeholder="Search bank..."
                      value={bankSearch}
                      onChange={(e) => setBankSearch(e.target.value)}
                    />
                  </div>

                  <div className="stop-dropdown-list">
                    {isLoadingBanks ? (
                      <div className="stop-dropdown-status">Loading banks...</div>
                    ) : banksError ? (
                      <div className="stop-dropdown-status stop-dropdown-error">
                        <span>{banksError}</span>
                        <button
                          type="button"
                          className="stop-dropdown-retry"
                          onClick={() => void loadBanks()}
                        >
                          Retry
                        </button>
                      </div>
                    ) : filteredBanks.length === 0 ? (
                      <div className="stop-dropdown-status">
                        {bankSearch.trim()
                          ? `No banks match "${bankSearch}".`
                          : 'No banks available.'}
                      </div>
                    ) : (
                      filteredBanks.map((bank) => {
                        const isSelected =
                          selectedBank?.bankCode === bank.bankCode &&
                          selectedBank?.name === bank.name;
                        return (
                          <button
                            key={`${bank.bankCode}-${bank.name}`}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`stop-dropdown-option ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedBank(bank);
                              setIsBankDropdownOpen(false);
                              setBankSearch('');
                            }}
                          >
                            <span className="stop-dropdown-option-name">{bank.name}</span>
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
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="section-label">Account number (NUBAN)</label>
              <input
                type="text"
                maxLength={10}
                placeholder="10 digits"
                className="modal-select"
                value={accountNumber}
                disabled={isSaving}
                onChange={(e) => {
                  setAccountNumber(e.target.value.replace(/\D/g, ''));
                  if (saveError) setSaveError('');
                }}
              />
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="section-label">Account name</label>
              <input
                type="text"
                className="modal-select"
                placeholder={isResolvingAccount ? 'Validating account...' : 'Account name will appear here'}
                value={accountName}
                readOnly
                style={{
                  backgroundColor: '#f9fafb',
                  color: accountName ? '#111827' : '#9ca3af',
                  fontWeight: accountName ? 500 : 400,
                }}
              />
              {resolveError && (
                <p className="form-error" style={{ marginTop: '0.4rem', marginBottom: 0 }}>
                  {resolveError}
                </p>
              )}
            </div>
          </div>

          <div
            className="modal-footer"
            style={{ marginTop: '1rem', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}
          >
            {saveError && (
              <p className="form-error" style={{ margin: 0, alignSelf: 'stretch' }}>
                {saveError}
              </p>
            )}
            <button type="submit" className="btn-primary" disabled={isBusy}>
              {isResolvingAccount
                ? 'Validating...'
                : isSaving
                  ? 'Saving...'
                  : 'Save bank account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
