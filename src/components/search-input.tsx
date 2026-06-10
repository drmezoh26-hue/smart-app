'use client';

import { useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { type SyntheticEvent, useEffect, useState } from 'react';

import { useDebounce } from '@/hooks/use-debounce';

interface SearchInputProps {
  placeholder?: string;
  className?: string;
  debounceMs?: number;
  onSearch?: (query: string) => void;
}

export const SearchInput = ({
  placeholder = 'Search...',
  className = '',
  debounceMs = 500,
  onSearch
}: SearchInputProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Note: Cast 'search' safely or use a strict route-id instead of '__root__' if possible
  const search = useSearch({ from: '__root__' }) as { q?: string };
  const currentSearchQuery = search?.q || '';

  const [searchValue, setSearchValue] = useState(currentSearchQuery);
  const debouncedSearchValue = useDebounce(searchValue, debounceMs);

  // Sync state if URL changes externally (e.g., back/forward browser navigation)
  useEffect(() => {
    setSearchValue(currentSearchQuery);
  }, [currentSearchQuery]);

  // Update URL or call callback when debounced value changes
  useEffect(() => {
    if (debouncedSearchValue !== currentSearchQuery) {
      if (onSearch) {
        onSearch(debouncedSearchValue);
      } else {
        navigate({
          to: location.pathname,
          search: prev => ({ ...prev, q: debouncedSearchValue || undefined }),
          replace: true
        });
      }
    }
  }, [debouncedSearchValue, currentSearchQuery, onSearch, navigate, location.pathname]);

  // Clear search when component unmounts (optional)
  useEffect(() => {
    return () => {
      if (searchValue && !onSearch) {
        navigate({
          to: location.pathname,
          search: prev => ({ ...prev, q: undefined }),
          replace: true
        });
      }
    };
  }, [searchValue, onSearch, navigate, location.pathname]);

  const handleSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (!debounceMs) {
      if (onSearch) {
        onSearch(searchValue);
      } else {
        navigate({
          to: location.pathname,
          search: prev => ({ ...prev, q: searchValue || undefined })
        });
      }
    }
  };

  const handleClear = () => {
    setSearchValue('');
    if (onSearch) {
      onSearch('');
    } else {
      navigate({
        to: location.pathname,
        search: prev => ({ ...prev, q: undefined })
      });
    }
  };

  return (
    <form
      className={`relative ${className}`}
      onSubmit={handleSubmit}
    >
      <div className='flex items-center rounded-md border border-gray-300 px-2 py-2 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-300'>
        <Search
          className='text-gray-400'
          size={18}
        />
        <input
          aria-label='Search'
          className='w-full px-2 text-sm outline-none'
          onChange={e => setSearchValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') {
              handleClear();
            }
          }}
          placeholder={placeholder}
          type='text'
          value={searchValue}
        />
        {searchValue && (
          <button
            aria-label='Clear search'
            className='text-gray-400 hover:text-gray-600'
            onClick={handleClear}
            type='button'
          >
            ✕
          </button>
        )}
      </div>
    </form>
  );
};
