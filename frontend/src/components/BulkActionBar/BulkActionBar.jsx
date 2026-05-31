const STATUSES = [
  { value: 'confirmed',     label: 'Confirmed' },
  { value: 'sysresponded',  label: 'Sysresponded' },
  { value: 'suspend',       label: 'Suspend' },
  { value: 'blacklisted',   label: 'Blacklisted' },
  { value: 'blacklistpub',  label: 'Blacklistpub' },
  { value: 'deletedbypub',  label: 'Deletedbypub' },
];

export default function BulkActionBar({
  selectedCount,
  onDelete,
  onStatusUpdate,
  onTransaction,
  onExport,
  statusMsg,
}) {
  const hasSelection = selectedCount > 0;

  const handleDelete = () => {
    if (!hasSelection) { alert('Please check at least one row.'); return; }
    if (window.confirm('Sure you want to delete? There is NO undo!')) onDelete();
  };

  const handleTransaction = () => {
    if (!hasSelection) { alert('Please check at least one row.'); return; }
    if (window.confirm('Sure you want to do this transaction? There is NO undo!')) onTransaction();
  };

  const handleStatusUpdate = (status) => {
    if (!hasSelection) { alert('Please check at least one row.'); return; }
    if (window.confirm('Sure you want to do this update? Note: it will not update the contributor status.')) {
      onStatusUpdate(status);
    }
  };

  return (
    <div className="bulk-bar">
      {selectedCount > 0 && (
        <span className="text-muted">
          <strong>{selectedCount}</strong> selected
        </span>
      )}

      <button className="btn btn-danger btn-sm" onClick={handleDelete}>
        🗑 Delete Selected
      </button>

      <button className="btn btn-secondary btn-sm" onClick={handleTransaction}>
        💳 Transaction
      </button>

      <select
        id="bulk-status-select"
        style={{ padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 13 }}
      >
        {STATUSES.map(s => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>

      <button
        className="btn btn-primary btn-sm"
        onClick={() => {
          const sel = document.getElementById('bulk-status-select').value;
          handleStatusUpdate(sel);
        }}
      >
        Update Status
      </button>

      <button className="btn btn-success btn-sm" onClick={onExport}>
        ⬇ Download CSV
      </button>

      {statusMsg && <span className="status-msg">{statusMsg}</span>}
    </div>
  );
}
