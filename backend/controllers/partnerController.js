const db = require('../db');

// ─── Helpers ──────────────────────────────────────────────────

/** Normalise a URL/domain from any format to bare domain. */
const normalizeDomain = (raw) =>
  raw
    .trim()
    .replace(/^https?:\/\/www\./i, '')
    .replace(/^https?:\/\//i,     '')
    .replace(/^www\./i,           '')
    .replace(/\/+$/,              '');

/** Parse the multiline textarea input into a clean unique array of terms. */
const parseSearchTerms = (rawInput) => {
  const terms = rawInput
    .replace(/\r\n/g, ',')
    .replace(/\n/g,   ',')
    .replace(/\r/g,   ',')
    .replace(/ /g,    ',')
    .split(',')
    .map(t => t.replace(/[\s\t]+/g, '').trim())
    .filter(Boolean);
  return [...new Set(terms)]; // deduplicate
};

/** Safe column whitelist — prevents SQL injection on dynamic column name. */
const ALLOWED_SEARCH_COLUMNS = ['website', 'primary_email', 'conversationby'];


// ═══════════════════════════════════════════════════════════════
// SEARCH  (replaces partnerDatabaseNEW_HELPER.php)
// POST /api/partners/search
// ═══════════════════════════════════════════════════════════════
const searchPartners = async (req, res) => {
  try {
    const { searching, coloumntofind, pagenow = 0 } = req.body;

    if (!searching || !searching.trim()) {
      return res.status(400).json({ error: 'Search term is required' });
    }

    if (!ALLOWED_SEARCH_COLUMNS.includes(coloumntofind)) {
      return res.status(400).json({ error: 'Invalid search column' });
    }

    const terms   = parseSearchTerms(searching);
    const results = [];
    const notFound = [];

    for (const term of terms) {
      const normalized = coloumntofind === 'website'
        ? normalizeDomain(term)
        : term.trim();

      // Main query — parameterised, ORDER BY preserves original status sort
      const [rows] = await db.query(
        `SELECT * FROM partner_site_record
         WHERE ${coloumntofind} = ?
         ORDER BY FIELD(status,
           'syscontacted','blacklisted','suspend','privatelisting','confirmed'
         ) DESC`,
        [normalized]
      );

      if (rows.length === 0) {
        notFound.push({ term: normalized, original: term });
        continue;
      }

      for (const row of rows) {
        // Deal count (from submit table)
        const [dealRows] = await db.query(
          "SELECT COUNT(*) AS cnt FROM submit WHERE status='ss' AND website=?",
          [row.website]
        );
        row.dealCount = Number(dealRows[0].cnt);

        // Semrush cross-DB data
        try {
          const [semRows] = await db.query(
            'SELECT * FROM semrush.web_stats WHERE website = ?',
            [row.website]
          );
          row.semrushData = semRows;
        } catch {
          row.semrushData = [];
        }

        // Casino cross-DB links
        try {
          const [casinoRows] = await db.query(
            `SELECT * FROM casino.casino_potential
             WHERE website = ? AND (article_link != '' OR ext_link != '')
             LIMIT 1`,
            [row.website]
          );
          row.casinoLinks = casinoRows[0] || null;
        } catch {
          row.casinoLinks = null;
        }

        results.push(row);
      }
    }

    // Active users for addedby dropdown
    const [users] = await db.query(
      "SELECT email FROM users WHERE user_type NOT LIKE '%-past%' ORDER BY email"
    );

    res.json({ results, notFound, users, pagenow: parseInt(pagenow) });

  } catch (err) {
    console.error('searchPartners error:', err);
    res.status(500).json({ error: 'Server error during search' });
  }
};


// ═══════════════════════════════════════════════════════════════
// UPDATE PARTNER RECORD  (replaces updatePartners.php action:updaterecord)
// PUT /api/partners/:id
// ═══════════════════════════════════════════════════════════════
const updatePartner = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      website, note, contributor, amedian, da, category,
      status, addedby, conver, linktype, sponsored,
      cpm_pricing, autoniches, doubt, casino, casinoprice,
      issuestring,
    } = req.body;

    // Update main record (all parameterised)
    await db.query(
      `UPDATE partner_site_record SET
        website        = ?,
        note           = ?,
        contributor    = ?,
        Amedian        = ?,
        domain_authority = ?,
        category       = ?,
        status         = ?,
        addedby        = ?,
        conversationby = ?,
        linktype       = ?,
        sponsored      = ?,
        cprice_std     = ?,
        autoniches     = ?,
        language       = ?,
        casino_check   = ?,
        casinopp       = ?
       WHERE id = ?`,
      [
        website, note, contributor, amedian, da, category,
        status, addedby, conver, linktype, sponsored,
        cpm_pricing, autoniches, doubt, casino, casinoprice,
        id,
      ]
    );

    // If blacklisted/suspended — store issue reason in comment field
    if (issuestring && issuestring.trim()) {
      await db.query(
        'UPDATE partner_site_record SET comment = ? WHERE id = ?',
        [issuestring, id]
      );
    }

    res.json({ success: true });

  } catch (err) {
    console.error('updatePartner error:', err);
    res.status(500).json({ error: 'Failed to update partner record' });
  }
};


// ═══════════════════════════════════════════════════════════════
// UPDATE EMAIL  (replaces updatePartners.php donefor:emailupdate)
// PUT /api/partners/:id/email
// ═══════════════════════════════════════════════════════════════
const updateEmail = async (req, res) => {
  try {
    const { id }    = req.params;
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email cannot be blank' });
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.json({ status: 'invalid' });
    }

    await db.query(
      'UPDATE partner_site_record SET primary_email = ? WHERE id = ?',
      [email.trim(), id]
    );

    res.json({ success: true, email: email.trim() });

  } catch (err) {
    console.error('updateEmail error:', err);
    res.status(500).json({ error: 'Failed to update email' });
  }
};


// ═══════════════════════════════════════════════════════════════
// REMOVE ENHANCED  (replaces updatePartners.php donefor:removeenhance)
// DELETE /api/partners/:id/enhanced
// ═══════════════════════════════════════════════════════════════
const removeEnhanced = async (req, res) => {
  try {
    const { id } = req.params;

    // Remove the word 'enhanced' from the extras column
    await db.query(
      `UPDATE partner_site_record
       SET extras = TRIM(REPLACE(LOWER(extras), 'enhanced', ''))
       WHERE id = ?`,
      [id]
    );

    res.json({ success: true });

  } catch (err) {
    console.error('removeEnhanced error:', err);
    res.status(500).json({ error: 'Failed to remove enhanced status' });
  }
};


// ═══════════════════════════════════════════════════════════════
// BULK DELETE  (replaces delete.php GET ?id=X)
// DELETE /api/partners/bulk
// ═══════════════════════════════════════════════════════════════
const bulkDelete = async (req, res) => {
  try {
    const { ids } = req.body; // array of IDs

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No IDs provided' });
    }

    // Sanitise: ensure all IDs are integers
    const safeIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
    if (safeIds.length === 0) {
      return res.status(400).json({ error: 'Invalid IDs' });
    }

    const placeholders = safeIds.map(() => '?').join(',');
    await db.query(
      `DELETE FROM partner_site_record WHERE id IN (${placeholders})`,
      safeIds
    );

    res.json({ success: true, deleted: safeIds.length });

  } catch (err) {
    console.error('bulkDelete error:', err);
    res.status(500).json({ error: 'Failed to delete records' });
  }
};


// ═══════════════════════════════════════════════════════════════
// BULK STATUS UPDATE  (replaces delete.php donefor:statupdate)
// PUT /api/partners/bulk-status
// ═══════════════════════════════════════════════════════════════
const bulkStatusUpdate = async (req, res) => {
  try {
    const { ids, status } = req.body;

    const ALLOWED_STATUSES = [
      'confirmed','sysresponded','suspend',
      'blacklisted','blacklistpub','deletedbypub','syscontacted',
    ];

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No IDs provided' });
    }

    const safeIds     = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
    const placeholders = safeIds.map(() => '?').join(',');

    await db.query(
      `UPDATE partner_site_record SET status = ? WHERE id IN (${placeholders})`,
      [status, ...safeIds]
    );

    res.json({ success: true, updated: safeIds.length });

  } catch (err) {
    console.error('bulkStatusUpdate error:', err);
    res.status(500).json({ error: 'Failed to update status' });
  }
};


// ═══════════════════════════════════════════════════════════════
// BULK TRANSACTION  (replaces transaction.php)
// POST /api/partners/bulk-transaction
// ═══════════════════════════════════════════════════════════════
const bulkTransaction = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No IDs provided' });
    }

    const safeIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));

    // Fetch partner records to process
    const placeholders = safeIds.map(() => '?').join(',');
    const [partners] = await db.query(
      `SELECT * FROM partner_site_record WHERE id IN (${placeholders})`,
      safeIds
    );

    // Insert transaction record for each (adjust table/fields to your schema)
    for (const partner of partners) {
      await db.query(
        `INSERT INTO transactions (partner_id, website, amount, created_at)
         VALUES (?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE created_at = NOW()`,
        [partner.id, partner.website, partner.Amedian || 0]
      );
    }

    res.json({ success: true, processed: safeIds.length });

  } catch (err) {
    console.error('bulkTransaction error:', err);
    res.status(500).json({ error: 'Failed to process transactions' });
  }
};


// ═══════════════════════════════════════════════════════════════
// PAYMENT INFO MODAL  (replaces editinfoajax.php)
// GET /api/partners/payment-info?email=xxx
// ═══════════════════════════════════════════════════════════════
const getPaymentInfo = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Fetch publisher account details
    const [rows] = await db.query(
      `SELECT * FROM publisher_accounts WHERE email = ? LIMIT 1`,
      [email.trim()]
    );

    if (rows.length === 0) {
      return res.json({ found: false, email });
    }

    res.json({ found: true, data: rows[0] });

  } catch (err) {
    console.error('getPaymentInfo error:', err);
    res.status(500).json({ error: 'Failed to fetch payment info' });
  }
};


// ═══════════════════════════════════════════════════════════════
// PARTNER ADDITIONAL INFO MODAL  (replaces editpartneraddajax.php)
// GET /api/partners/:id/additional-info
// ═══════════════════════════════════════════════════════════════
const getPartnerAdditionalInfo = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM partner_site_record WHERE id = ? LIMIT 1',
      [parseInt(id)]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Partner not found' });
    }

    // Also fetch related history / notes if table exists
    let history = [];
    try {
      const [histRows] = await db.query(
        'SELECT * FROM partner_history WHERE partner_id = ? ORDER BY created_at DESC LIMIT 20',
        [parseInt(id)]
      );
      history = histRows;
    } catch {
      history = [];
    }

    res.json({ partner: rows[0], history });

  } catch (err) {
    console.error('getPartnerAdditionalInfo error:', err);
    res.status(500).json({ error: 'Failed to fetch partner details' });
  }
};


// ═══════════════════════════════════════════════════════════════
// EXPORT  (replaces sortclientdownload.php)
// POST /api/partners/export
// ═══════════════════════════════════════════════════════════════
const exportPartners = async (req, res) => {
  try {
    const { ids } = req.body; // optional — if empty, export all from last search

    let rows;
    if (Array.isArray(ids) && ids.length > 0) {
      const safeIds     = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
      const placeholders = safeIds.map(() => '?').join(',');
      const [result] = await db.query(
        `SELECT website, Amedian, cprice_std, cprice_std_da, domain_authority,
                trust_flow, category, status, primary_email, autoniches,
                conversationby, addedby, confirm_date
         FROM partner_site_record WHERE id IN (${placeholders})`,
        safeIds
      );
      rows = result;
    } else {
      return res.status(400).json({ error: 'No IDs provided for export' });
    }

    // Build CSV
    const headers = [
      'Website','Publisher Price','Client Price','DA-CP',
      'DA','TF','Category','Status','Email',
      'Niches','ConversationBy','AddedBy','Confirm Date'
    ];

    const csvLines = [
      headers.join(','),
      ...rows.map(r => [
        r.website,
        `$${r.Amedian || ''}`,
        `$${r.cprice_std || ''}`,
        `$${r.cprice_std_da || ''}`,
        r.domain_authority || '',
        r.trust_flow || '',
        r.category || '',
        r.status || '',
        r.primary_email || '',
        (r.autoniches || '').replace(/,/g, '-'),
        r.conversationby || '',
        r.addedby || '',
        r.confirm_date ? new Date(r.confirm_date).toLocaleDateString('en-GB') : '',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ];

    const csv = csvLines.join('\n');
    const filename = `partners_export_${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);

  } catch (err) {
    console.error('exportPartners error:', err);
    res.status(500).json({ error: 'Failed to export data' });
  }
};


module.exports = {
  searchPartners,
  updatePartner,
  updateEmail,
  removeEnhanced,
  bulkDelete,
  bulkStatusUpdate,
  bulkTransaction,
  getPaymentInfo,
  getPartnerAdditionalInfo,
  exportPartners,
};
