import {
  exportCustomerData,
  getCustomerProfile,
  onboardCustomerAccount,
  requestCustomerDeletion,
  toggleCustomerFavourite,
  updateCustomerProfileData,
} from '../services/customerAccountService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createCustomerAccountController(deps = {}) {
  const onboard = deps.onboardCustomerAccount || onboardCustomerAccount;
  const getProfile = deps.getCustomerProfile || getCustomerProfile;
  const updateProfile = deps.updateCustomerProfileData || updateCustomerProfileData;
  const toggleFavourite = deps.toggleCustomerFavourite || toggleCustomerFavourite;
  const exportData = deps.exportCustomerData || exportCustomerData;
  const requestDeletion = deps.requestCustomerDeletion || requestCustomerDeletion;

  return {
    async onboardCustomer(req, res) {
      const result = await onboard(req.auth, req.body);
      return sendCreated(res, result, 'Customer account onboarded');
    },
    async getProfile(req, res) {
      const profile = await getProfile(req.auth.uid);
      return sendSuccess(res, { profile }, 'Customer profile loaded');
    },
    async updateProfile(req, res) {
      const profile = await updateProfile(req.auth.uid, req.body);
      return sendSuccess(res, { profile }, 'Customer profile updated');
    },
    async toggleFavourite(req, res) {
      const result = await toggleFavourite(req.auth.uid, req.params.designId);
      return sendSuccess(res, result, 'Favourite designs updated');
    },
    async exportData(req, res) {
      const data = await exportData(req.auth.uid);
      return sendSuccess(res, data, 'Customer data export generated');
    },
    async requestDeletion(req, res) {
      const result = await requestDeletion(req.auth.uid);
      return sendSuccess(res, result, 'Account deletion request recorded');
    },
  };
}
