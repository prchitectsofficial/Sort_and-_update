import { useState } from 'react';
import StatusChangeModal from '../Modals/StatusChangeModal.jsx';

const STATUS_OPTIONS = [
  'syscontacted','sysresponded','confirmed',
  'blacklisted','blacklistpub','deletedbypub','suspend',
];

const CATEGORY_OPTIONS = [
  { value: 'a',  label: 'Guest Post (A)' },
  { value: 'd',  label: 'Banner Ad (D)' },
  { value: 'ad', label: 'Guest Post & Banner (AD)' },
];

const DA_OPTIONS = Array.from({ length: 101 }, (_, i) => i);

const DOUBT_OPTIONS = [
  { value: '',            label: 'None' },
  { value: 'doubtful',   label: 'Doubtful' },
  { value: 'notblog',    label: 'Non Blog' },
  { value: 'nonenglish', label: 'Non English' },
  { value: 'notworking', label: 'Not Working' },
];

const CASINO_OPTIONS = [
  { value: 'noauto',    label: 'NoAuto' },
  { value: 'yesauto',   label: 'YesAuto' },
  { value: 'nomanual',  label: 'NoManual' },
  { value: 'yesmanual', label: 'YesManual' },
];

// Helper: colour class for status text
const statusClass = (status) => {
  if (status === 'confirmed')    return 'status-confirmed';
  if (status === 'privatelisting') return 'status-privatelisting';
  if (['blacklisted','blacklistpub','suspend','deletedbypub'].includes(status))
    return 'status-blacklisted';
  return '';
};

// Helper: row background class
const rowBgClass = (status) =>
  (status === 'confirmed' || status === 'privatelisting') ? 'row-green' : 'row-tan';

// Helper: format date dd-mm-yy
const fmtDate = (d) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'2-digit', year:'2-digit' }); }
  catch { return '—'; }
};

// Helper: email username part only
const shortEmail = (email) => {
  if (!email) return '';
  const idx = email.lastIndexOf('@');
  return idx > 0
    ? email.slice(0, 1).toUpperCase() + email.slice(1, idx)
    : email;
};

export default function EditableRow({
  partner,
  index,
  users,
  selected,
  onSelect,
  onSave,
  onRemoveEnhanced,
  onUpdateEmail,
  onOpenPaymentModal,
  onOpenPartnerModal,
}) {
  const [editMode, setEditMode]         = useState(false);
  const [vals, setVals]                 = useState({ ...partner });
  const [showStatusModal, setShowStatus] = useState(false);
  const [pendingSave, setPendingSave]   = useState(null); // holds vals when modal is shown
  const [emailEditMode, setEmailEdit]   = useState(false);
  const [emailVal, setEmailVal]         = useState(partner.primary_email || '');
  const [savingEmail, setSavingEmail]   = useState(false);

  const set = (field, value) => setVals(v => ({ ...v, [field]: value }));

  // ── Validate & Save ──────────────────────────────────────────
  const handleSaveClick = () => {
    // 1. Email required unless syscontacted
    if (!emailVal && vals.status !== 'syscontacted') {
      alert('Pub Email is empty. Please update email first.');
      return;
    }

    // 2. Casino price → must be yesmanual
    if (Number(vals.casinopp) > 0 && vals.casino_check !== 'yesmanual') {
      alert('Casino should be yesmanual if a price is given.');
      return;
    }

    // 3. Amedian changed but cprice unchanged → warn
    if (
      String(vals.Amedian)    !== String(partner.Amedian) &&
      String(vals.cprice_std) === String(partner.cprice_std)
    ) {
      if (!window.confirm('Warning: CP will be updated based on DA price slab. Still want to proceed?')) return;
    }

    // 4. Status changed to blacklisted / suspend → collect reasons
    if (
      vals.status !== partner.status &&
      (vals.status === 'suspend' || vals.status === 'blacklisted')
    ) {
      setPendingSave({ ...vals });
      setShowStatus(true);
      return;
    }

    // 5. Normal save
    onSave({ ...vals, primary_email: emailVal }, '');
    setEditMode(false);
  };

  const handleStatusModalSubmit = (issuestring) => {
    onSave({ ...pendingSave, primary_email: emailVal }, issuestring);
    setPendingSave(null);
    setShowStatus(false);
    setEditMode(false);
  };

  // ── Email inline edit ────────────────────────────────────────
  const handleSaveEmail = async () => {
    if (!emailVal.trim()) { alert("Email can't be blank"); return; }
    setSavingEmail(true);
    const result = await onUpdateEmail(partner.id, emailVal);
    setSavingEmail(false);
    if (result?.status === 'invalid') {
      alert('Invalid email. Please check the email address.');
      return;
    }
    setEmailEdit(false);
  };

  // ── Enhanced removal ─────────────────────────────────────────
  const handleRemoveEnhanced = () => {
    if (window.confirm('Sure you want to remove enhanced Client Price for this website?')) {
      onRemoveEnhanced(partner.id);
    }
  };

  const isEnhanced = partner.extras && String(partner.extras).toLowerCase().includes('enhanced');

  // ─────────────────────────────────────────────────────────────
  return (
    <>
      <tr className={rowBgClass(partner.status)}>

        {/* Checkbox */}
        <td className="col-check">
          <input type="checkbox" checked={selected} onChange={() => onSelect(partner.id)} />
        </td>

        {/* # */}
        <td className="col-num">{index}</td>

        {/* Website */}
        <td>
          {editMode
            ? <input className="edit-input" value={vals.website}
                onChange={e => set('website', e.target.value)} style={{ width: 80 }} />
            : <a href={`http://${partner.website}`} target="_blank" rel="noreferrer"
                title={partner.website} style={{ fontSize: 11 }}>
                {partner.website}
              </a>
          }
        </td>

        {/* Note / icons */}
        <td style={{ minWidth: 100 }}>
          {/* Payment info icon */}
          <span
            title="Update Payment Info"
            style={{ cursor: 'pointer', marginRight: 4 }}
            onClick={() => onOpenPaymentModal(partner.primary_email)}
          >💳</span>

          {/* Contributor badge */}
          {partner.contributor && (
            <span title={`Via Contributor: ${partner.contributor}`} style={{ marginRight: 3 }}>👤</span>
          )}
          {/* Premium */}
          {partner.status === 'premium' && <span title="Premium" style={{ marginRight: 3 }}>⭐</span>}
          {/* Nofollow */}
          {partner.linktype === 'nofollow' && <span title="Nofollow" style={{ marginRight: 3 }}>🔒</span>}
          {/* Deal count */}
          {Number(partner.dealCount) > 0 && (
            <span title={`${partner.dealCount} successful deal(s)`} style={{ marginRight: 3 }}>
              🤝{partner.dealCount}
            </span>
          )}
          {/* Publisher note */}
          {partner.note_pub && (
            <span title={`Publisher Note: ${partner.note_pub}`} style={{ marginRight: 3 }}>📝</span>
          )}
          {/* Note */}
          {partner.note && !editMode && (
            <span title={`Note: ${partner.note}`} style={{ marginRight: 3 }}>🗒</span>
          )}

          {editMode && (
            <div style={{ marginTop: 4 }}>
              <input className="edit-input" value={vals.note}
                onChange={e => set('note', e.target.value)}
                placeholder="Note" style={{ width: 90, marginBottom: 3 }} />
              <input className="edit-input" value={vals.contributor}
                onChange={e => set('contributor', e.target.value)}
                placeholder="Contributor" style={{ width: 90 }} />
            </div>
          )}
        </td>

        {/* PP (Publisher Price) */}
        <td>
          {editMode
            ? <input className="edit-input" value={vals.Amedian}
                onChange={e => set('Amedian', e.target.value)} style={{ width: 50 }} />
            : <span
                style={{
                  fontWeight: 'bold',
                  color: (partner.oldamedian && partner.pc_date !== '0000-00-00 00:00:00')
                    ? 'orange' : 'inherit'
                }}
                title={partner.Amedian}
              >
                ${partner.Amedian}
              </span>
          }
        </td>

        {/* CP - DACP */}
        <td>
          {editMode
            ? <input className="edit-input" value={vals.cprice_std}
                onChange={e => set('cprice_std', e.target.value)} style={{ width: 50 }} />
            : <span title={partner.cprice_std} style={{ fontWeight: 'bold' }}>${partner.cprice_std}</span>
          }
          <br />
          <span style={{ fontSize: 11 }}>${partner.cprice_std_da}</span>
        </td>

        {/* DA - TF */}
        <td>
          {editMode
            ? <select className="edit-select" value={vals.domain_authority}
                onChange={e => set('domain_authority', e.target.value)} style={{ width: 55 }}>
                {DA_OPTIONS.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            : <span title={partner.domain_authority} style={{ fontWeight: 'bold' }}>{partner.domain_authority}</span>
          }
          <br />
          <span style={{ fontSize: 11 }}>TF:{partner.trust_flow}</span>
        </td>

        {/* Semrush */}
        <td style={{ fontSize: 11 }}>
          <span>SR:{partner.semrush}</span>
          {Array.isArray(partner.semrushData) && partner.semrushData.map((s, i) => (
            <div key={i}>{s.country}=&gt;{s.key_count}</div>
          ))}
        </td>

        {/* Category */}
        <td>
          {editMode
            ? <select className="edit-select" value={vals.category}
                onChange={e => set('category', e.target.value)}>
                <option value={partner.category}>{partner.category}</option>
                {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            : <span title={partner.category} style={{ fontWeight: 'bold', fontSize: 11 }}>{partner.category}</span>
          }
        </td>

        {/* Status */}
        <td>
          {editMode
            ? <select className="edit-select" value={vals.status}
                onChange={e => set('status', e.target.value)} style={{ width: 80 }}>
                <option value={partner.status}>——</option>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            : <span className={statusClass(partner.status)} title={partner.comment}>
                {partner.status}
              </span>
          }
          {isEnhanced && (
            <button className="badge-enhanced" onClick={handleRemoveEnhanced} style={{ marginLeft: 4 }}>
              Enhanced
            </button>
          )}
        </td>

        {/* Confirm Date */}
        <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
          {fmtDate(partner.confirm_date)}
        </td>

        {/* Conversation / AddedBy */}
        <td>
          {editMode ? (
            <>
              <input className="edit-input" value={vals.conversationby}
                onChange={e => set('conversationby', e.target.value)}
                style={{ width: 90, marginBottom: 3 }} />
              <select className="edit-select" value={vals.addedby}
                onChange={e => set('addedby', e.target.value)} style={{ width: 90 }}>
                <option value={partner.addedby}>{shortEmail(partner.addedby)}</option>
                <option value="ravinder@accu-ratemedia.com">Ravinder</option>
                {users.map(u => (
                  <option key={u.email} value={u.email}>{shortEmail(u.email)}</option>
                ))}
              </select>
            </>
          ) : (
            <>
              <div title={partner.conversationby} style={{ fontSize: 11, fontWeight: 'bold' }}>
                {partner.conversationby}
              </div>
              <div title={partner.addedby} style={{ fontSize: 11, color: '#6b7280' }}>
                {shortEmail(partner.addedby)}
              </div>
            </>
          )}
        </td>

        {/* Publisher Email */}
        <td style={{ minWidth: 110 }}>
          {emailEditMode ? (
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                className="edit-input"
                value={emailVal}
                onChange={e => setEmailVal(e.target.value)}
                style={{ width: 100 }}
              />
              <button className="icon-btn" title="Save email" onClick={handleSaveEmail} disabled={savingEmail}>
                💾
              </button>
              <button className="icon-btn" onClick={() => { setEmailEdit(false); setEmailVal(partner.primary_email || ''); }}>
                ✕
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span title={partner.primary_email} style={{ fontSize: 11 }}>
                {partner.primary_email || <span className="text-muted">—</span>}
              </span>
              <button className="icon-btn" title="Edit email" onClick={() => setEmailEdit(true)}>✏</button>
            </div>
          )}
        </td>

        {/* Link type / Niches / Sponsored */}
        <td style={{ minWidth: 90 }}>
          {editMode ? (
            <>
              <select className="edit-select" value={vals.linktype}
                onChange={e => set('linktype', e.target.value)} style={{ width: 70, marginBottom: 3 }}>
                <option value={partner.linktype}>——</option>
                <option value="dofollow">Dofollow</option>
                <option value="nofollow">Nofollow</option>
              </select>
              <input className="edit-input" value={vals.autoniches}
                onChange={e => set('autoniches', e.target.value)}
                style={{ width: 80, marginBottom: 3 }} placeholder="Niches" />
              <select className="edit-select" value={vals.sponsored}
                onChange={e => set('sponsored', e.target.value)} style={{ width: 50 }}>
                <option value={partner.sponsored}>——</option>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </>
          ) : (
            <>
              <div style={{ fontSize: 11 }} title={partner.linktype}>{partner.linktype}</div>
              <div style={{ fontSize: 11 }} title={partner.autoniches}>{partner.autoniches}</div>
              <div style={{ fontSize: 11 }}>Spon:{partner.sponsored}</div>
            </>
          )}
        </td>

        {/* Doubt */}
        <td>
          {editMode
            ? <select className="edit-select" value={vals.language}
                onChange={e => set('language', e.target.value)} style={{ width: 80 }}>
                {DOUBT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            : <span title={partner.language} style={{ fontSize: 11 }}>{partner.language}</span>
          }
        </td>

        {/* Casino */}
        <td>
          {editMode ? (
            <>
              <select className="edit-select" value={vals.casino_check}
                onChange={e => set('casino_check', e.target.value)} style={{ width: 70, marginBottom: 3 }}>
                {CASINO_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <input className="edit-input" value={vals.casinopp}
                onChange={e => set('casinopp', e.target.value)}
                style={{ width: 55 }} placeholder="Price" />
            </>
          ) : (
            <>
              <div style={{ fontSize: 11 }}>{partner.casino_check}</div>
              <div style={{ fontSize: 11 }}>${partner.casinopp}</div>
              {partner.casinoLinks && (
                <>
                  <a href={partner.casinoLinks.article_link} target="_blank" rel="noreferrer"
                    style={{ fontSize: 11, display: 'block' }}>ALink</a>
                  <a href={partner.casinoLinks.ext_link} target="_blank" rel="noreferrer"
                    style={{ fontSize: 11, display: 'block' }}>ELink</a>
                </>
              )}
            </>
          )}
        </td>

        {/* Edit / Save actions */}
        <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>
          {/* Partner info */}
          <button className="icon-btn" title="Partner Additional Details"
            onClick={() => onOpenPartnerModal(partner.id)}>ℹ</button>

          {!editMode ? (
            <button className="icon-btn" title="Edit" onClick={() => setEditMode(true)}>✏</button>
          ) : (
            <>
              <button className="icon-btn" title="Save" onClick={handleSaveClick}
                style={{ color: '#16a34a', fontWeight: 'bold' }}>💾</button>
              <button className="icon-btn" title="Cancel"
                onClick={() => { setEditMode(false); setVals({ ...partner }); }}
                style={{ color: '#dc2626' }}>✕</button>
            </>
          )}
        </td>

      </tr>

      {/* Status change modal (suspend / blacklist reason) */}
      {showStatusModal && (
        <StatusChangeModal
          onSubmit={handleStatusModalSubmit}
          onClose={() => { setShowStatus(false); setPendingSave(null); }}
        />
      )}
    </>
  );
}
