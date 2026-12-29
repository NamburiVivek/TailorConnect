import {
  createCustomerMeasurement,
  listCustomerMeasurements,
  setCurrentCustomerMeasurement,
  updateCustomerMeasurement,
} from '../services/measurementService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createMeasurementController(deps = {}) {
  const list = deps.listCustomerMeasurements || listCustomerMeasurements;
  const create = deps.createCustomerMeasurement || createCustomerMeasurement;
  const update = deps.updateCustomerMeasurement || updateCustomerMeasurement;
  const setCurrent = deps.setCurrentCustomerMeasurement || setCurrentCustomerMeasurement;

  return {
    async listMeasurements(req, res) {
      const measurements = await list(req.auth.uid);
      return sendSuccess(res, { measurements }, 'Measurements loaded');
    },
    async createMeasurement(req, res) {
      const measurements = await create(req.auth.uid, req.body, req.auth.role);
      return sendCreated(res, { measurements }, 'Measurement snapshot saved');
    },
    async updateMeasurement(req, res) {
      const measurements = await update(req.auth, req.params.id, req.body);
      return sendSuccess(res, { measurements }, 'Measurement snapshot updated');
    },
    async setCurrentMeasurement(req, res) {
      const measurements = await setCurrent(req.auth.uid, req.params.id);
      return sendSuccess(res, { measurements }, 'Current measurement profile updated');
    },
  };
}
