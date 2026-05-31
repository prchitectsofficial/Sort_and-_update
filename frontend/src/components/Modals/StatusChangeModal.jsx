import { useState } from 'react';

const REASONS = [
  'Domain for sale',
  'Site is dead',
  'Site is redirecting to new domain',
  'Site error',
  'Not publishing paid content',
  'Not Publishing ANY content',
  'Site safety error',
];

export default function StatusChangeModal({ onSubmit, onClose }) {
  const [selected, setSelected] = useState([]);
  const [other,    setOther]    = useState('');
  const [error,    setError]    = useState('');

  const toggleReason = (reason) => {
    setSelected(prev =>
      prev.includes(reason)
        ? prev.filter(r => r !== reason)
        : [...prev, reason]
    );
  };

  const handleSubmit = () => {
    const all = other.trim()
      ? [...selected, other.trim()]
      : [...selected];

    if (all.length === 0) {
      setError('Please choose at least one option to continue.');
      return;
    }
    onSubmit(all.join(','));
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <h3>Reason for Blacklisted / Suspend</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <p style={{ marginBottom: 12, fontWeight: 'bold', fontSize: 13 }}>
            Select all reasons that apply:
          </p>

          {REASONS.map(reason => (
            <label key={reason} style={{ display: 'block', marginBottom: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={selected.includes(reason)}
                onChange={() => toggleReason(reason)}
                style={{ marginRight: 8 }}
              />
              {reason}
            </label>
          ))}

          <div className="form-group mt-12">
            <label>Any other reason:</label>
            <input
              type="text"
              className="form-control"
              value={other}
              onChange={e => setOther(e.target.value)}
              placeholder="Enter custom reason…"
            />
          </div>

          {error && <p className="text-red mt-8">{error}</p>}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={handleSubmit}>Submit</button>
        </div>
      </div>
    </div>
  );
}
