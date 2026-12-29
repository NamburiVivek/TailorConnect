import {
  createCategory,
  createFabric,
  createProduct,
  createPublicEnquiry,
  DEFAULT_TAILORING_SERVICES,
  duplicateProduct,
  listAllCategories,
  listAllFabrics,
  listAllProducts,
  listEnquiries,
  listPublicCategories,
  listPublicFabrics,
  listPublicProducts,
  updateCategory,
  updateFabric,
  updateProduct,
} from '../services/catalogService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createCatalogController(deps = {}) {
  const svc = {
    listPublicCategories,
    listAllCategories,
    createCategory,
    updateCategory,
    listPublicProducts,
    listAllProducts,
    createProduct,
    updateProduct,
    duplicateProduct,
    listPublicFabrics,
    listAllFabrics,
    createFabric,
    updateFabric,
    createPublicEnquiry,
    listEnquiries,
    ...deps,
  };

  return {
    async getPublicCategories(_req, res) {
      const categories = await svc.listPublicCategories();
      return sendSuccess(res, { categories }, 'Categories loaded');
    },
    async getPublicProducts(req, res) {
      const products = await svc.listPublicProducts({
        category: req.query.category,
        audience: req.query.audience,
      });
      return sendSuccess(res, { products }, 'Products loaded');
    },
    async getPublicFabrics(_req, res) {
      const fabrics = await svc.listPublicFabrics();
      return sendSuccess(res, { fabrics }, 'Fabrics loaded');
    },
    async getPublicServices(_req, res) {
      return sendSuccess(res, { services: DEFAULT_TAILORING_SERVICES }, 'Services loaded');
    },
    async submitEnquiry(req, res) {
      const enquiry = await svc.createPublicEnquiry(req.body);
      return sendCreated(res, { enquiry }, 'Enquiry submitted successfully');
    },

    // Admin operations
    async getAdminCategories(_req, res) {
      const categories = await svc.listAllCategories();
      return sendSuccess(res, { categories }, 'Admin categories loaded');
    },
    async createAdminCategory(req, res) {
      const category = await svc.createCategory(req.body);
      return sendCreated(res, { category }, 'Category saved');
    },
    async updateAdminCategory(req, res) {
      const category = await svc.updateCategory(req.params.id, req.body);
      return sendSuccess(res, { category }, 'Category updated');
    },
    async getAdminProducts(_req, res) {
      const products = await svc.listAllProducts();
      return sendSuccess(res, { products }, 'Admin products loaded');
    },
    async createAdminProduct(req, res) {
      const product = await svc.createProduct(req.body);
      return sendCreated(res, { product }, 'Product created');
    },
    async updateAdminProduct(req, res) {
      const product = await svc.updateProduct(req.params.id, req.body);
      return sendSuccess(res, { product }, 'Product updated');
    },
    async duplicateAdminProduct(req, res) {
      const product = await svc.duplicateProduct(req.params.id);
      return sendCreated(res, { product }, 'Product duplicated');
    },
    async getAdminFabrics(_req, res) {
      const fabrics = await svc.listAllFabrics();
      return sendSuccess(res, { fabrics }, 'Admin fabrics loaded');
    },
    async createAdminFabric(req, res) {
      const fabric = await svc.createFabric(req.body);
      return sendCreated(res, { fabric }, 'Fabric added');
    },
    async updateAdminFabric(req, res) {
      const fabric = await svc.updateFabric(req.params.id, req.body);
      return sendSuccess(res, { fabric }, 'Fabric updated');
    },
    async getAdminEnquiries(_req, res) {
      const enquiries = await svc.listEnquiries();
      return sendSuccess(res, { enquiries }, 'Enquiries loaded');
    },
  };
}
