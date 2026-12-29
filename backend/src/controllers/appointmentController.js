import {
  createAppointmentRecord,
  getAvailabilityConfig,
  getAvailableSlotsForDate,
  listAppointmentsForCaller,
  saveAvailabilityConfig,
  updateAppointmentRecord,
} from '../services/appointmentService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';

export function createAppointmentController(deps = {}) {
  const svc = {
    getAvailabilityConfig,
    saveAvailabilityConfig,
    getAvailableSlotsForDate,
    listAppointmentsForCaller,
    createAppointmentRecord,
    updateAppointmentRecord,
    ...deps,
  };

  return {
    async getAvailability(_req, res) {
      const availability = await svc.getAvailabilityConfig();
      return sendSuccess(res, { availability }, 'Availability loaded');
    },
    async updateAvailability(req, res) {
      const availability = await svc.saveAvailabilityConfig(req.body);
      return sendSuccess(res, { availability }, 'Availability rules updated');
    },
    async getSlots(req, res) {
      const slotInfo = await svc.getAvailableSlotsForDate(req.query.date);
      return sendSuccess(res, slotInfo, 'Available slots calculated');
    },
    async listAppointments(req, res) {
      const appointments = await svc.listAppointmentsForCaller(req.auth);
      return sendSuccess(res, { appointments }, 'Appointments loaded');
    },
    async createAppointment(req, res) {
      const appointment = await svc.createAppointmentRecord(req.auth, req.body);
      return sendCreated(res, { appointment }, 'Appointment booked');
    },
    async updateAppointment(req, res) {
      const appointment = await svc.updateAppointmentRecord(
        req.auth,
        req.params.id,
        req.body
      );
      return sendSuccess(res, { appointment }, 'Appointment updated');
    },
  };
}
