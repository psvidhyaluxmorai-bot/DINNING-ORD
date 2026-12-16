import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api } from '../../services/api.js';
import './GlobalSearch.css';

export default function GlobalSearch() {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      const response = await api(`search/?q=${encodeURIComponent(term)}`);
      if (!active) return;
      setResults(response.ok && Array.isArray(response.data?.results) ? response.data.results : []);
      setLoading(false);
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('keydown', closeEscape);
    };
  }, [open]);

  const choose = (item) => {
    setOpen(false);
    setQuery('');
    navigate(item.url);
  };

  return (
    <div className="global-search" ref={rootRef}>
      <label className="global-search-field">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          value={query}
          placeholder="Search menu, orders, staff..."
          aria-label="Global search"
          aria-expanded={open && query.trim().length >= 2}
          aria-controls="global-search-results"
          onFocus={() => setOpen(true)}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) choose(results[0]);
          }}
        />
        {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={15} /></button>}
      </label>

      {open && query.trim().length >= 2 && (
        <div className="global-search-results" id="global-search-results" role="listbox" aria-label="Search results">
          {loading ? <p className="global-search-state">Searching…</p> : results.length ? results.map((item) => (
            <button type="button" role="option" key={item.id} onClick={() => choose(item)}>
              <span className="global-search-result-main"><b>{item.title}</b><small>{item.detail}</small></span>
              <span className="global-search-type">{item.type}</span>
            </button>
          )) : <p className="global-search-state">No results found</p>}
        </div>
      )}
    </div>
  );
}
