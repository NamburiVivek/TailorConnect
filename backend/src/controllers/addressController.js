import {
  createCustomerAddress,
  deleteCustomerAddress,
  listCustomerAddresses,
  updateCustomerAddress,
} from '../services/addressService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createAddressController(deps = {}) {
  const list = deps.listCustomerAddresses || listCustomerAddresses;
  const create = deps.createCustomerAddress || createCustomerAddress;
  const update = deps.updateCustomerAddress || updateCustomerAddress;
  const remove = deps.deleteCustomerAddress || deleteCustomerAddress;

  return {
    async listAddresses(req, res) {
      const addresses = await list(req.auth.uid);
      return sendSuccess(res, { addresses }, 'Addresses loaded');
    },
    async createAddress(req, res) {
      const address = await create(req.auth.uid, req.body);
      return sendCreated(res, { address }, 'Address saved');
    },
    async updateAddress(req, res) {
      const address = await update(req.auth.uid, req.params.id, req.body);
      return sendSuccess(res, { address }, 'Address updated');
    },
    async deleteAddress(req, res) {
      const result = await remove(req.auth.uid, req.params.id);
      return sendSuccess(res, result, 'Address deleted');
    },
  };
}
