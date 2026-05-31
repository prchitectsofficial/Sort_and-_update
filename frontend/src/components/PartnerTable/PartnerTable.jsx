import { useState } from 'react';
import EditableRow    from './EditableRow.jsx';
import BulkActionBar  from '../BulkActionBar/BulkActionBar.jsx';

const TABLE_HEADERS = [
  '✓', '#', 'Website', 'Note', 'PP', 'CP-DACP',
  'DA-TF', 'Semrush', 'Cat', 'Status', 'Confirm Date',
  'Conv/AddedBy', 'Pub Email', 'DATA', 'Doubt', 'Casino', 'Edit',
];

export default function PartnerTable({
  results,
  notFound,
  users,
  pagenow,
  onSave,
  onRemoveEnhanced,
  onUpdateEmail,
  onDelete,
  onStatusUpdate,
  onTransaction,
  onExport,
  onPrev,
  onNext,
  onOpenPaymentModal,
  onOpenPartnerModal,
  statusMsg,
}) {
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [selectAll,   setSelectAll]   = useState(false);

  // ── Selection handlers ───────────────────────────────────────
  const toggleOne = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectAll) {
      setSelectedIds(new Set());
      setSelectAll(false);
    } else {
      setSelectedIds(new Set(results.map(r => r.id)));
      setSelectAll(true);
    }
  };

  const selectedArray = [...selectedIds];

  // ── Bulk actions ─────────────────────────────────────────────
  const handleDelete      = () => onDelete(selectedArray);
  const handleTransaction = () => onTransaction(selectedArray);
  const handleStatusUpdate= (status) => onStatusUpdate(selectedArray, status);
  const handleExport      = () => onExport(selectedArray.length > 0 ? selectedArray : results.map(r => r.id));

  // ── No results ───────────────────────────────────────────────
  if (results.length === 0 && notFound.length === 0) return null;

  return (
    <div className="card">
      <div className="card-header">
        Search Results — {results.length} partner{results.length !== 1 ? 's' : ''} found
      </div>
      <div className="card-body" style={{ padding: '12px 16px' }}>

        {/* Not found list */}
        {notFound.length > 0 && (
          <ul className="not-found-list" style={{ marginBottom: 12 }}>
            {notFound.map((nf, i) => (
              <li key={i}>No results found for: <strong>{nf.term}</strong></li>
            ))}
          </ul>
        )}

        {/* Bulk action bar */}
        {results.length > 0 && (
          <BulkActionBar
            selectedCount={selectedIds.size}
            onDelete={handleDelete}
            onStatusUpdate={handleStatusUpdate}
            onTransaction={handleTransaction}
            onExport={handleExport}
            statusMsg={statusMsg}
          />
        )}

        {/* Table */}
        {results.length > 0 && (
          <div className="table-wrapper">
            <table id="data_tbl">
              <thead>
                <tr>
                  {TABLE_HEADERS.map((h, i) => (
                    <th key={i}>
                      {h === '✓'
                        ? <input type="checkbox" checked={selectAll} onChange={toggleAll} />
                        : h
                      }
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((partner, idx) => (
                  <EditableRow
                    key={partner.id}
                    partner={partner}
                    index={idx + 1}
                    users={users}
                    selected={selectedIds.has(partner.id)}
                    onSelect={toggleOne}
                    onSave={(updatedVals, issuestring) => onSave(partner.id, updatedVals, issuestring)}
                    onRemoveEnhanced={onRemoveEnhanced}
                    onUpdateEmail={onUpdateEmail}
                    onOpenPaymentModal={onOpenPaymentModal}
                    onOpenPartnerModal={onOpenPartnerModal}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {results.length > 0 && (
          <div className="pagination">
            <button onClick={onPrev} disabled={pagenow <= 0}>← Previous</button>
            <span style={{ padding: '5px 12px', fontSize: 13, color: '#6b7280' }}>
              Page {pagenow + 1}
            </span>
            <button onClick={onNext}>Next →</button>
          </div>
        )}

      </div>
    </div>
  );
}
