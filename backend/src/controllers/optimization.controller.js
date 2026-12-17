import {
  getOptimizationById,
  runOptimization,
} from '../services/optimization.service.js';

export async function createOptimization(req, res, next) {
  try {
    const run = await runOptimization(req.validatedBody);
    res.status(201).json({ data: run });
  } catch (err) {
    next(err);
  }
}

export async function getOptimization(req, res, next) {
  try {
    const run = await getOptimizationById(req.validatedParams.id);
    res.json({ data: run });
  } catch (err) {
    next(err);
  }
}
