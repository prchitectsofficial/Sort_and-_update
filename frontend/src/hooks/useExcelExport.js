import api from '../api/client.js';

/**
 * useExcelExport
 * Triggers a CSV download — either via server API or client-side table capture.
 */
export function useExcelExport() {

  /**
   * Server-side CSV export (preferred for data integrity).
   * Sends selected IDs to the server which returns a proper CSV.
   */
  const exportViaServer = async (ids) => {
    try {
      const response = await api.post(
        '/partners/export',
        { ids },
        { responseType: 'blob' }
      );

      const url      = window.URL.createObjectURL(new Blob([response.data]));
      const link     = document.createElement('a');
      const now      = new Date();
      const filename = `partners_${now.getDate()}.${now.getMonth()+1}.${now.getFullYear()}.csv`;

      link.href     = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

    } catch (err) {
      console.error('Export failed:', err);
      alert('Export failed. Please try again.');
    }
  };

  /**
   * Client-side Excel export (captures the rendered #data_tbl HTML table).
   * Mirrors the original partnerDatabase.js download button logic.
   */
  const exportViaTable = () => {
    const table = document.getElementById('data_tbl');
    if (!table) { alert('No data to export.'); return; }

    const now      = new Date();
    const postfix  = `${now.getDate()}.${now.getMonth()+1}.${now.getFullYear()}_${now.getHours()}.${now.getMinutes()}`;
    const html     = table.outerHTML.replace(/ /g, '%20');
    const dataType = 'data:application/vnd.ms-excel';

    // Open as Excel
    window.open(`${dataType},${encodeURIComponent(table.outerHTML)}`);

    // Also trigger download link
    const a      = document.createElement('a');
    a.href       = `${dataType},${html}`;
    a.download   = `partners_${postfix}.xls`;
    a.click();
  };

  return { exportViaServer, exportViaTable };
}
