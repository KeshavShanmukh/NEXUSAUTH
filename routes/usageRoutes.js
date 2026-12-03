const express = require('express');
const router = express.Router();
const usageService = require('../services/usageService');
const quotaService = require('../services/quotaService');
const { requireAuth } = require('../middleware/auth');
const { parsePagination } = require('../utils/pagination');

// GET /api/v1/usage/me
router.get('/me', requireAuth, (req, res, next) => {
  try {
    const summary = usageService.getUserUsageSummary(req.user.id);
    res.status(200).json({
      success: true,
      ...summary
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/usage/me/history
router.get('/me/history', requireAuth, (req, res, next) => {
  try {
    const { limit, offset } = parsePagination(req.query.limit, req.query.offset, 20);
    const featureName = req.query.feature || null;
    const status = req.query.status || null;

    const history = usageService.getUserUsageHistory(req.user.id, {
      limit,
      offset,
      featureName,
      status
    });

    res.status(200).json({
      success: true,
      ...history
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/usage/me/quotas
router.get('/me/quotas', requireAuth, (req, res, next) => {
  try {
    const quotaData = quotaService.getUserQuotas(req.user.id);
    res.status(200).json({
      success: true,
      ...quotaData
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
