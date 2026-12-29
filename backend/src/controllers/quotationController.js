import {
  createQuotationRequestRecord,
  listQuotationsForCaller,
  respondToQuotationByCustomer,
  updateQuotationByAdmin,
} from '../services/quotationService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createQuotationController(deps = {}) {
  const svc = {
    createQuotationRequestRecord,
    listQuotationsForCaller,
    updateQuotationByAdmin,
    respondToQuotationByCustomer,
    ...deps,
  };

  return {
    async listQuotations(req, res) {
      const quotations = await svc.listQuotationsForCaller(req.auth);
      return sendSuccess(res, { quotations }, 'Quotations loaded');
    },
    async requestQuotation(req, res) {
      const quotation = await svc.createQuotationRequestRecord(req.auth, req.body);
      return sendCreated(res, { quotation }, 'Quotation request submitted');
    },
    async respondQuotation(req, res) {
      const quotation = await svc.respondToQuotationByCustomer(
        req.auth,
        req.params.id,
        req.body
      );
      return sendSuccess(res, { quotation }, `Quotation ${req.body.decision.toLowerCase()}`);
    },
    async updateAdminQuotation(req, res) {
      const quotation = await svc.updateQuotationByAdmin(req.params.id, req.body, req.auth);
      return sendSuccess(res, { quotation }, 'Quotation updated');
    },
  };
}
