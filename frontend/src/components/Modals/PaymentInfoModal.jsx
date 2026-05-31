import { useEffect, useState } from 'react';
import api from '../../api/client.js';

export default function PaymentInfoModal({ email, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (!email) return;
    api.get('/partners/payment-info', { params: { email } })
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load payment info.'))
      .finally(() => setLoading(false));
  }, [email]);

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <h3>Account Details</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {loading && (
            <div className="spinner-wrap">
              <div className="spinner" />
              <p>Fetching data… please wait.</p>
            </div>
          )}

          {error && <p className="text-red">{error}</p>}

          {!loading && data && !data.found && (
            <p className="text-muted">No payment information found for <strong>{email}</strong>.</p>
          )}

          {!loading && data?.found && (
            <table>
              <tbody>
                {Object.entries(data.data).map(([key, val]) => (
                  <tr key={key}>
                    <td style={{ fontWeight: 'bold', whiteSpace: 'nowrap', paddingRight: 12 }}>
                      {key.replace(/_/g, ' ').toUpperCase()}
                    </td>
                    <td>{val ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
