import {
  addSavedPaymentMethod,
  createRazorpayPaymentOrder,
  generateInvoicePdfBuffer,
  listPaymentsForCaller,
  listSavedPaymentMethods,
  markPaymentFailedOrCancelled,
  processRazorpayWebhook,
  recordOfflinePaymentOrRefund,
  removeSavedPaymentMethod,
  setDefaultSavedPaymentMethod,
  validateCouponRecord,
  verifyAndCaptureRazorpayPayment,
} from '../services/paymentService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createPaymentController(deps = {}) {
  const svc = {
    validateCouponRecord,
    createRazorpayPaymentOrder,
    verifyAndCaptureRazorpayPayment,
    markPaymentFailedOrCancelled,
    processRazorpayWebhook,
    listPaymentsForCaller,
    recordOfflinePaymentOrRefund,
    listSavedPaymentMethods,
    addSavedPaymentMethod,
    setDefaultSavedPaymentMethod,
    removeSavedPaymentMethod,
    generateInvoicePdfBuffer,
    ...deps,
  };

  return {
    async validateCoupon(req, res) {
      const result = await svc.validateCouponRecord(req.body.code, req.body.baseAmount);
      return sendSuccess(res, result, result.message);
    },
    async createOrder(req, res) {
      const result = await svc.createRazorpayPaymentOrder(req.auth, req.body);
      return sendCreated(res, result, 'Razorpay payment order created');
    },
    async verifyPayment(req, res) {
      const result = await svc.verifyAndCaptureRazorpayPayment(req.auth, req.body);
      return sendSuccess(res, result, 'Payment verified and recorded');
    },
    async markFailed(req, res) {
      const payment = await svc.markPaymentFailedOrCancelled(req.auth, req.body);
      return sendSuccess(res, { payment }, 'Payment failure recorded');
    },
    async webhook(req, res) {
      const sig = req.headers['x-razorpay-signature'];
      const result = await svc.processRazorpayWebhook(req.body, sig);
      return sendSuccess(res, result, 'Webhook processed');
    },
    async listPayments(req, res) {
      const transactions = await svc.listPaymentsForCaller(req.auth);
      return sendSuccess(res, { transactions }, 'Payments loaded');
    },
    async downloadInvoicePdf(req, res) {
      const pdfBuffer = await svc.generateInvoicePdfBuffer(req.auth, req.params.id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="SHAPE-${req.params.id}.pdf"`);
      return res.status(200).send(pdfBuffer);
    },
    async listMethods(req, res) {
      const methods = await svc.listSavedPaymentMethods(req.auth.uid);
      return sendSuccess(res, { methods }, 'Saved payment methods loaded');
    },
    async addMethod(req, res) {
      const methods = await svc.addSavedPaymentMethod(req.auth.uid, req.body);
      return sendCreated(res, { methods }, 'Payment method saved');
    },
    async setDefaultMethod(req, res) {
      const methods = await svc.setDefaultSavedPaymentMethod(req.auth.uid, req.params.id);
      return sendSuccess(res, { methods }, 'Default payment method updated');
    },
    async deleteMethod(req, res) {
      const methods = await svc.removeSavedPaymentMethod(req.auth.uid, req.params.id);
      return sendSuccess(res, { methods }, 'Payment method removed');
    },
    async recordOffline(req, res) {
      const payment = await svc.recordOfflinePaymentOrRefund(req.body, req.auth);
      return sendCreated(res, { payment }, 'Studio payment record saved');
    },
  };
}
