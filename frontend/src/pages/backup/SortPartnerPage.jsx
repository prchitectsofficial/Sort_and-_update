import { useState, useRef }  from 'react';
import TopMenu          from '../components/Layout/TopMenu.jsx';
import SearchPanel      from '../components/SearchPanel/SearchPanel.jsx';
import PartnerTable     from '../components/PartnerTable/PartnerTable.jsx';
import PaymentInfoModal from '../components/Modals/PaymentInfoModal.jsx';
import PartnerInfoModal from '../components/Modals/PartnerInfoModal.jsx';
import api              from '../api/client.js';
import { useExcelExport } from '../hooks/useExcelExport.js';

export default function SortPartnerPage({ user, onLogout }) {
  // ── Search state ─────────────────────────────────────────────
  const [results,   setResults]   = useState([]);
  const [notFound,  setNotFound]  = useState([]);
  const [users,     setUsers]     = useState([]);
  const [pagenow,   setPagenow]   = useState(0);
  const [loading,   setLoading]   = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Last search params — kept for pagination re-fires
  const lastSearch = useRef({ term: '', column: 'website' });

  // ── Modal state ──────────────────────────────────────────────
  const [paymentModal, setPaymentModal] = useState({ open: false, email: null });
  const [partnerModal, setPartnerModal] = useState({ open: false, id: null });

  const { exportViaServer } = useExcelExport();

  // ═══════════════════════════════════════════════════════════
  // SEARCH
  // ═══════════════════════════════════════════════════════════
  const doSearch = async (term, column, page = 0) => {
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await api.post('/partners/search', {
        searching:     term,
        coloumntofind: column,
        pagenow:       page,
      });
      setResults(res.data.results  || []);
      setNotFound(res.data.notFound || []);
      setUsers(res.data.users      || []);
      setPagenow(page);

      // Scroll to results
      setTimeout(() => window.scrollTo({ top: 600, behavior: 'smooth' }), 200);
    } catch (err) {
      alert(err.response?.data?.error || 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = ({ term, column }) => {
    lastSearch.current = { term, column };
    doSearch(term, column, 0);
  };

  const handlePrev = () => {
    const next = Math.max(0, pagenow - 1);
    doSearch(lastSearch.current.term, lastSearch.current.column, next);
  };

  const handleNext = () => {
    doSearch(lastSearch.current.term, lastSearch.current.column, pagenow + 1);
  };

  // Refresh results (used after save/delete)
  const refreshResults = () => {
    if (lastSearch.current.term) {
      doSearch(lastSearch.current.term, lastSearch.current.column, pagenow);
    }
  };

  // ═══════════════════════════════════════════════════════════
  // SAVE (update partner record)
  // ═══════════════════════════════════════════════════════════
  const handleSave = async (id, vals, issuestring) => {
    try {
      await api.put(`/partners/${id}`, {
        website:     vals.website,
        note:        vals.note,
        contributor: vals.contributor,
        amedian:     vals.Amedian,
        da:          vals.domain_authority,
        category:    vals.category,
        status:      vals.status,
        addedby:     vals.addedby,
        conver:      vals.conversationby,
        linktype:    vals.linktype,
        sponsored:   vals.sponsored,
        cpm_pricing: vals.cprice_std,
        autoniches:  vals.autoniches,
        doubt:       vals.language,
        casino:      vals.casino_check,
        casinoprice: vals.casinopp,
        issuestring,
      });
      refreshResults();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save. Please try again.');
    }
  };

  // ═══════════════════════════════════════════════════════════
  // EMAIL UPDATE
  // ═══════════════════════════════════════════════════════════
  const handleUpdateEmail = async (id, email) => {
    try {
      const res = await api.put(`/partners/${id}/email`, { email });
      if (res.data.status === 'invalid') return { status: 'invalid' };
      return { success: true };
    } catch {
      return { status: 'error' };
    }
  };

  // ═══════════════════════════════════════════════════════════
  // REMOVE ENHANCED
  // ═══════════════════════════════════════════════════════════
  const handleRemoveEnhanced = async (id) => {
    try {
      await api.delete(`/partners/${id}/enhanced`);
      refreshResults();
    } catch {
      alert('Failed to remove enhanced status.');
    }
  };

  // ═══════════════════════════════════════════════════════════
  // BULK DELETE
  // ═══════════════════════════════════════════════════════════
  const handleDelete = async (ids) => {
    try {
      await api.delete('/partners/bulk', { data: { ids } });
      setResults(prev => prev.filter(r => !ids.includes(r.id)));
      setStatusMsg(`Deleted ${ids.length} record(s).`);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed.');
    }
  };

  // ═══════════════════════════════════════════════════════════
  // BULK STATUS UPDATE
  // ═══════════════════════════════════════════════════════════
  const handleStatusUpdate = async (ids, status) => {
    try {
      await api.put('/partners/bulk-status', { ids, status });
      // Update status in local state (no need to re-fetch)
      setResults(prev =>
        prev.map(r => ids.includes(r.id) ? { ...r, status } : r)
      );
      setStatusMsg('Status updated successfully.');
      setTimeout(() => setStatusMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Status update failed.');
    }
  };

  // ═══════════════════════════════════════════════════════════
  // BULK TRANSACTION
  // ═══════════════════════════════════════════════════════════
  const handleTransaction = async (ids) => {
    try {
      await api.post('/partners/bulk-transaction', { ids });
      setStatusMsg(`Transaction processed for ${ids.length} record(s).`);
      setTimeout(() => setStatusMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Transaction failed.');
    }
  };

  // ═══════════════════════════════════════════════════════════
  // EXPORT
  // ═══════════════════════════════════════════════════════════
  const handleExport = (ids) => exportViaServer(ids);

  // ═══════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <>
      <TopMenu user={user} onLogout={onLogout} />

      <div className="page-content">

        {/* Search form */}
        <SearchPanel onSearch={handleSearch} loading={loading} />

        {/* Loading spinner */}
        {loading && (
          <div className="spinner-wrap">
            <div className="spinner" />
            <p>Searching…</p>
          </div>
        )}

        {/* Results */}
        {!loading && (
          <PartnerTable
            results={results}
            notFound={notFound}
            users={users}
            pagenow={pagenow}
            onSave={handleSave}
            onRemoveEnhanced={handleRemoveEnhanced}
            onUpdateEmail={handleUpdateEmail}
            onDelete={handleDelete}
            onStatusUpdate={handleStatusUpdate}
            onTransaction={handleTransaction}
            onExport={handleExport}
            onPrev={handlePrev}
            onNext={handleNext}
            onOpenPaymentModal={(email) => setPaymentModal({ open: true, email })}
            onOpenPartnerModal={(id)    => setPartnerModal({ open: true, id })}
            statusMsg={statusMsg}
          />
        )}

      </div>

      {/* Payment Info Modal */}
      {paymentModal.open && (
        <PaymentInfoModal
          email={paymentModal.email}
          onClose={() => setPaymentModal({ open: false, email: null })}
        />
      )}

      {/* Partner Additional Info Modal */}
      {partnerModal.open && (
        <PartnerInfoModal
          partnerId={partnerModal.id}
          onClose={() => setPartnerModal({ open: false, id: null })}
        />
      )}
    </>
  );
}
