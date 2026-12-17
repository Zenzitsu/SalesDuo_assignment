import {
  getAllProducts,
  getProductRuns,
} from '../services/optimization.service.js';

export async function listProducts(_req, res, next) {
  try {
    const products = await getAllProducts();
    res.json({ data: products });
  } catch (err) {
    next(err);
  }
}

export async function listRunsForProduct(req, res, next) {
  try {
    const { asin } = req.validatedParams;
    const { marketplace } = req.validatedQuery;
    const runs = await getProductRuns(asin, marketplace);
    res.json({ data: runs });
  } catch (err) {
    next(err);
  }
}
