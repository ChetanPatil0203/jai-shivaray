const expenseService = require('../services/expenseService');
const { asyncHandler } = require('../middleware/auth');

exports.listExpenses = asyncHandler(async (req, res) => {
  const result = await expenseService.listExpenses();
  res.json(result);
});

exports.createExpense = asyncHandler(async (req, res) => {
  const result = await expenseService.createExpense(req.body || {});
  res.status(201).json(result);
});

exports.deleteExpense = asyncHandler(async (req, res) => {
  const result = await expenseService.deleteExpense(req.params.id);
  res.json(result);
});
