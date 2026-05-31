import { useEffect, useState } from 'react';
import api from '../../api/client.js';

const FIELD_LABELS = {
  website:          'Website',
  note:             'Note',
  note_pub:         'Publisher Note',
  contributor:      'Contributor',
  Amedian:          'Publisher Price',
  cprice_std:       'Client Price (CP)',
  cprice_std_da:    'DA Client Price',
  domain_authority: 'Domain Authority',
  trust_flow:       'Trust Flow',
  semrush:          'Semrush',
  category:         'Category',
  status:           'Status',
  confirm_date:     'Confirm Date',
  conversationby:   'Conversation By',
  addedby:          'Added By',
  primary_email:    'Publisher Email',
  linktype:         'Link Type',
  autoniches:       'Auto Niches',
  sponsored:        'Sponsored',
  language:         'Doubt / Language',
  casino_check:     'Casino Check',
  casinopp:         'Casino Price',
  extras:           'Extras',
};

export default function PartnerInfoModal({ partnerId, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (!partnerId) return;
    api.get(`/partners/${partnerId}/additional-info`)
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load partner details.'))
      .finally(() => setLoading(false));
  }, [partnerId]);

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ width: 560 }}>
        <div className="modal-header">
          <h3>Partner Additional Details</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {loading && (
            <div className="spinner-wrap">
              <div className="spinner" />
              <p>Fetching partner data…</p>
            </div>
          )}

          {error && <p className="text-red">{error}</p>}

          {!loading && data?.partner && (
            <>
              <table style={{ marginBottom: 16 }}>
                <tbody>
                  {Object.entries(FIELD_LABELS).map(([key, label]) => (
                    data.partner[key] !== undefined && data.partner[key] !== null && data.partner[key] !== '' ? (
                      <tr key={key}>
                        <td style={{ fontWeight: 'bold', whiteSpace: 'nowrap', paddingRight: 12, width: 180 }}>
                          {label}
                        </td>
                        <td style={{ wordBreak: 'break-word' }}>{String(data.partner[key])}</td>
                      </tr>
                    ) : null
                  ))}
                </tbody>
              </table>

              {data.history && data.history.length > 0 && (
                <>
                  <h4 style={{ marginBottom: 8 }}>History</h4>
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Action</th>
                        <th>By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.history.map((h, i) => (
                        <tr key={i}>
                          <td>{h.created_at ? new Date(h.created_at).toLocaleDateString('en-GB') : '—'}</td>
                          <td>{h.action || '—'}</td>
                          <td>{h.done_by || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
