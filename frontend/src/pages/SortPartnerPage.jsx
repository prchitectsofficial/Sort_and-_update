import { useState, useRef }  from 'react';
import TopMenu          from '../components/Layout/TopMenu.jsx';
import SearchPanel      from '../components/SearchPanel/SearchPanel.jsx';
import PartnerTable     from '../components/PartnerTable/PartnerTable.jsx';
import PaymentInfoModal from '../components/Modals/PaymentInfoModal.jsx';
import PartnerInfoModal from '../components/Modals/PartnerInfoModal.jsx';
import api              from '../api/client.js';
import { useExcelExport } from '../hooks/useExcelExport.js';

export default function SortPartnerPage() {
  // ── Search state ─────────────────────────────────────────────
  const [results,   setResults]   = useState([]);
  const [notFound,  setNotFound]  = useState([]);
  const [users,     setUsers]     = useState([]);
  const [pagenow,   setPagenow]   = useState(0);
  const [loading,   setLoading]   = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Keep last search params for pagination & refresh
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
      setResults(res.data.results   || []);
      setNotFound(res.data.notFound || []);
      setUsers(res.data.users       || []);
      setPagenow(page);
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

  const handlePrev = () =>
    doSearch(lastSearch.current.term, lastSearch.current.column, Math.max(0, pagenow - 1));

  const handleNext = () =>
    doSearch(lastSearch.current.term, lastSearch.current.column, pagenow + 1);

  const refreshResults = () => {
    if (lastSearch.current.term)
      doSearch(lastSearch.current.term, lastSearch.current.column, pagenow);
  };

  // ═══════════════════════════════════════════════════════════
  // SAVE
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
      <TopMenu />

      <div className="page-content">

        <SearchPanel onSearch={handleSearch} loading={loading} />

        {loading && (
          <div className="spinner-wrap">
            <div className="spinner" />
            <p>Searching…</p>
          </div>
        )}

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

      {paymentModal.open && (
        <PaymentInfoModal
          email={paymentModal.email}
          onClose={() => setPaymentModal({ open: false, email: null })}
        />
      )}

      {partnerModal.open && (
        <PartnerInfoModal
          partnerId={partnerModal.id}
          onClose={() => setPartnerModal({ open: false, id: null })}
        />
      )}
    </>
  );
}
