import {
  addOrderMessageOrAlteration,
  bulkAdvanceAdminOrders,
  createCustomerOrderRecord,
  createWalkInOrderRecord,
  getOrderByIdForCaller,
  listOrdersForCaller,
  updateAdminOrderRecord,
} from '../services/orderService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createOrderController(deps = {}) {
  const svc = {
    createCustomerOrderRecord,
    createWalkInOrderRecord,
    listOrdersForCaller,
    getOrderByIdForCaller,
    addOrderMessageOrAlteration,
    updateAdminOrderRecord,
    bulkAdvanceAdminOrders,
    ...deps,
  };

  return {
    async listOrders(req, res) {
      const orders = await svc.listOrdersForCaller(req.auth);
      return sendSuccess(res, { orders }, 'Orders loaded');
    },
    async getOrder(req, res) {
      const order = await svc.getOrderByIdForCaller(req.auth, req.params.id);
      return sendSuccess(res, { order }, 'Order loaded');
    },
    async createOrder(req, res) {
      const order = await svc.createCustomerOrderRecord(req.auth, req.body);
      return sendCreated(res, { order }, 'Custom order submitted');
    },
    async addMessage(req, res) {
      const order = await svc.addOrderMessageOrAlteration(req.auth, req.params.id, req.body);
      return sendSuccess(res, { order }, 'Message recorded');
    },
    async listAdminOrders(req, res) {
      const orders = await svc.listOrdersForCaller(req.auth);
      return sendSuccess(res, { orders }, 'Admin orders loaded');
    },
    async createWalkInOrder(req, res) {
      const order = await svc.createWalkInOrderRecord(req.body);
      return sendCreated(res, { order }, 'Studio order created');
    },
    async updateAdminOrder(req, res) {
      const order = await svc.updateAdminOrderRecord(req.params.id, req.body);
      return sendSuccess(res, { order }, 'Order updated');
    },
    async bulkAdvance(req, res) {
      const result = await svc.bulkAdvanceAdminOrders(req.body.orderIds);
      return sendSuccess(res, result, 'Selected orders advanced');
    },
  };
}
