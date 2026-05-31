import { useState } from 'react';

const COLUMNS = [
  { value: 'website',        label: 'Website' },
  { value: 'primary_email',  label: 'Publisher Email' },
  { value: 'conversationby', label: 'Conversation Email' },
];

export default function SearchPanel({ onSearch, loading }) {
  const [term,   setTerm]   = useState('');
  const [column, setColumn] = useState('website');

  const parsed = term
    .split(/[\n,\r ]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const uniqueCount = [...new Set(parsed)].length;

  const handleSearch = () => {
    if (!term.trim()) return;
    onSearch({ term, column });
  };

  const handleKeyDown = (e) => {
    // Ctrl+Enter to search
    if (e.key === 'Enter' && e.ctrlKey) handleSearch();
  };

  return (
    <div className="card">
      <div className="card-header">🔍 Update Partner&#39;s Site</div>
      <div className="card-body">

        <div className="form-group">
          <label>Search for:</label>
          <textarea
            className="form-control"
            rows={5}
            placeholder="Paste site URLs, emails here — one per line, comma, or space separated…"
            value={term}
            onChange={e => setTerm(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <p className="text-muted mt-8">
            Parsed: <strong>{uniqueCount}</strong> unique term{uniqueCount !== 1 ? 's' : ''} &nbsp;·&nbsp; Ctrl+Enter to search
          </p>
        </div>

        <div className="form-group">
          <label>Select Column:</label>
          <select
            className="form-control"
            style={{ maxWidth: 280 }}
            value={column}
            onChange={e => setColumn(e.target.value)}
          >
            {COLUMNS.map(col => (
              <option key={col.value} value={col.value}>{col.label}</option>
            ))}
          </select>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleSearch}
          disabled={loading || !term.trim()}
        >
          {loading ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Searching…</> : 'Search Partner'}
        </button>

      </div>
    </div>
  );
}
