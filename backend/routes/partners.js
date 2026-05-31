const express        = require('express');
const router         = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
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
} = require('../controllers/partnerController');

// All partner routes require authentication
router.use(requireAuth);

// Search
router.post('/search',            searchPartners);

// Single partner update
router.put('/:id',                updatePartner);
router.put('/:id/email',          updateEmail);
router.delete('/:id/enhanced',    removeEnhanced);

// Modals / info
router.get('/payment-info',       getPaymentInfo);
router.get('/:id/additional-info', getPartnerAdditionalInfo);

// Bulk operations
router.delete('/bulk',            bulkDelete);
router.put('/bulk-status',        bulkStatusUpdate);
router.post('/bulk-transaction',  bulkTransaction);

// Export
router.post('/export',            exportPartners);

module.exports = router;
