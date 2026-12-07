import {
  acceptAiProposal,
  addAssembly,
  addPhoto,
  addPriceBookLine,
  approveEstimate,
  convertEstimateToInvoice,
  createCustomer,
  dismissAiProposal,
  recordPayment,
  removeLine,
  setPaymentRemote,
  updateJobNotes,
  updatePayment,
  voidPayment,
  requestAiSuggestions,
  rescheduleVisit,
  saveSignature,
  selectOption,
  sendEstimate,
  sendOnMyWay,
  setReminder,
  setVisitStatus,
  toggleChecklist,
  updateLine,
} from "@/lib/data/mutations";
import {
  addJobChecklistItem,
  emptyTrash,
  moveJobChecklistItem,
  restoreTrash,
  rewordJobChecklistItem,
  saveChecklistTemplate,
  setLargeDeleteThreshold,
  trashChecklistItem,
  trashJob,
} from "@/lib/data/office";
import type { FieldOpsRepository } from "@/lib/data/repository";
import { seed } from "@/lib/data/seed";

export function createMemoryRepository(): FieldOpsRepository {
  return {
    async load() {
      return structuredClone(seed);
    },
    async rescheduleVisit(db, input) {
      return rescheduleVisit(db, input);
    },
    async setVisitStatus(db, visitId, status) {
      return setVisitStatus(db, visitId, status);
    },
    async sendOnMyWay(db, visitId) {
      return sendOnMyWay(db, visitId);
    },
    async toggleChecklist(db, itemId, actorId) {
      return toggleChecklist(db, itemId, actorId);
    },
    async addPhoto(db, visitId, kind) {
      return addPhoto(db, visitId, kind);
    },
    async saveSignature(db, visitId, signedName, dataUrl) {
      return saveSignature(db, visitId, signedName, dataUrl);
    },
    async createCustomer(db, input) {
      return createCustomer(db, input);
    },
    async addPriceBookLine(db, optionId, priceBookItemId) {
      return addPriceBookLine(db, optionId, priceBookItemId);
    },
    async addAssembly(db, optionId, assemblyId) {
      return addAssembly(db, optionId, assemblyId);
    },
    async updateLine(db, lineId, patch) {
      return updateLine(db, lineId, patch);
    },
    async removeLine(db, lineId, actorId) {
      return removeLine(db, lineId, actorId);
    },
    async trashJob(db, jobId, actorId) {
      return trashJob(db, jobId, actorId);
    },
    async trashChecklistItem(db, itemId, actorId) {
      return trashChecklistItem(db, itemId, actorId);
    },
    async restoreTrash(db, trashId) {
      return restoreTrash(db, trashId);
    },
    async emptyTrash(db) {
      return emptyTrash(db);
    },
    async addJobChecklistItem(db, checklistId, label, actorId) {
      return addJobChecklistItem(db, checklistId, label, actorId);
    },
    async rewordJobChecklistItem(db, itemId, label, actorId) {
      return rewordJobChecklistItem(db, itemId, label, actorId);
    },
    async moveJobChecklistItem(db, itemId, direction, actorId) {
      return moveJobChecklistItem(db, itemId, direction, actorId);
    },
    async saveChecklistTemplate(db, input) {
      return saveChecklistTemplate(db, input);
    },
    async setLargeDeleteThreshold(db, cents) {
      return setLargeDeleteThreshold(db, cents);
    },
    async selectOption(db, estimateId, optionId) {
      return selectOption(db, estimateId, optionId);
    },
    async sendEstimate(db, estimateId) {
      return sendEstimate(db, estimateId);
    },
    async approveEstimate(db, estimateId) {
      return approveEstimate(db, estimateId);
    },
    async requestAiSuggestions(db, estimateId) {
      return requestAiSuggestions(db, estimateId);
    },
    async acceptAiProposal(db, proposalId, optionId) {
      return acceptAiProposal(db, proposalId, optionId);
    },
    async dismissAiProposal(db, proposalId) {
      return dismissAiProposal(db, proposalId);
    },
    async convertEstimateToInvoice(db, estimateId) {
      return convertEstimateToInvoice(db, estimateId);
    },
    async recordPayment(db, input) {
      return recordPayment(db, input);
    },
    async updatePayment(db, input) {
      return updatePayment(db, input);
    },
    async voidPayment(db, paymentId) {
      return voidPayment(db, paymentId);
    },
    async updateJobNotes(db, jobId, notes) {
      return updateJobNotes(db, jobId, notes);
    },
    async setPaymentRemote(db, paymentId, remoteId) {
      return setPaymentRemote(db, paymentId, remoteId);
    },
    async setReminder(db, reminderId, enabled) {
      return setReminder(db, reminderId, enabled);
    },
  };
}
