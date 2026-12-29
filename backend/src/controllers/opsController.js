import {
  createManualAdminCustomer,
  getAdminDashboardAndReports,
  getShopSettingsRecord,
  listAdminCustomers,
  saveShopSettingsRecord,
  toggleAdminCustomerActive,
} from '../services/adminOpsService.js';
import {
  createInventoryItem,
  listInventoryAndMovements,
  recordInventoryMovement,
} from '../services/inventoryService.js';
import {
  listNotificationsForCaller,
  sendAdminNotification,
} from '../services/notificationService.js';
import {
  deleteReviewRecord,
  listAdminReviews,
  listPublicReviews,
  moderateReviewRecord,
  submitCustomerReview,
} from '../services/reviewService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createOpsController(deps = {}) {
  const svc = {
    listInventoryAndMovements,
    createInventoryItem,
    recordInventoryMovement,
    listPublicReviews,
    listAdminReviews,
    submitCustomerReview,
    moderateReviewRecord,
    deleteReviewRecord,
    listNotificationsForCaller,
    sendAdminNotification,
    listAdminCustomers,
    createManualAdminCustomer,
    toggleAdminCustomerActive,
    getAdminDashboardAndReports,
    getShopSettingsRecord,
    saveShopSettingsRecord,
    ...deps,
  };

  return {
    // Public / Customer
    async getPublicReviews(_req, res) {
      const reviews = await svc.listPublicReviews();
      return sendSuccess(res, { reviews }, 'Published reviews loaded');
    },
    async submitReview(req, res) {
      const review = await svc.submitCustomerReview(req.auth, req.body);
      return sendCreated(res, { review }, 'Review submitted for moderation');
    },
    async listNotifications(req, res) {
      const notifications = await svc.listNotificationsForCaller(req.auth);
      return sendSuccess(res, { notifications }, 'Notifications loaded');
    },

    // Admin Inventory
    async getInventory(_req, res) {
      const data = await svc.listInventoryAndMovements();
      return sendSuccess(res, data, 'Inventory loaded');
    },
    async addInventoryItem(req, res) {
      const item = await svc.createInventoryItem(req.body);
      return sendCreated(res, { item }, 'Inventory item added');
    },
    async moveInventoryStock(req, res) {
      const result = await svc.recordInventoryMovement(req.params.id, req.body);
      return sendSuccess(res, result, 'Stock movement recorded');
    },

    // Admin Reviews
    async getAdminReviews(_req, res) {
      const reviews = await svc.listAdminReviews();
      return sendSuccess(res, { reviews }, 'Reviews loaded');
    },
    async moderateReview(req, res) {
      const review = await svc.moderateReviewRecord(req.params.id, req.body);
      return sendSuccess(res, { review }, 'Review updated');
    },
    async deleteReview(req, res) {
      const result = await svc.deleteReviewRecord(req.params.id);
      return sendSuccess(res, result, 'Review deleted');
    },

    // Admin Notifications
    async sendNotification(req, res) {
      const notification = await svc.sendAdminNotification(req.body);
      return sendCreated(res, { notification }, 'Notification processed');
    },

    // Admin Customers
    async getCustomers(_req, res) {
      const customers = await svc.listAdminCustomers();
      return sendSuccess(res, { customers }, 'Customers loaded');
    },
    async addCustomer(req, res) {
      const customer = await svc.createManualAdminCustomer(req.body);
      return sendCreated(res, { customer }, 'Customer added');
    },
    async toggleCustomerActive(req, res) {
      const result = await svc.toggleAdminCustomerActive(req.params.id);
      return sendSuccess(res, result, 'Customer status updated');
    },

    // Admin Dashboard, Reports & Settings
    async getDashboard(_req, res) {
      const data = await svc.getAdminDashboardAndReports();
      return sendSuccess(res, data, 'Dashboard analytics loaded');
    },
    async getShopSettings(_req, res) {
      const settings = await svc.getShopSettingsRecord();
      return sendSuccess(res, { settings }, 'Shop settings loaded');
    },
    async saveShopSettings(req, res) {
      const settings = await svc.saveShopSettingsRecord(req.body);
      return sendSuccess(res, { settings }, 'Shop settings saved');
    },
  };
}
