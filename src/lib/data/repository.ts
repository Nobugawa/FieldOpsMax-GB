import type {
  Database,
  NewCustomerInput,
  PaymentMethod,
  Photo,
  RecordPaymentInput,
  UpdatePaymentInput,
  RescheduleInput,
  VisitStatus,
} from "@/lib/data/types";

/**
 * Persistence seam. Screens call the React store, and the store calls this.
 * `createMemoryRepository` is the prototype. A later SupabaseRepository can
 * implement the same methods against Postgres (organization_id RLS) and
 * return the refreshed snapshot. Stripe stays outside this interface: the
 * pay page only records a payment row after a hosted checkout result.
 */
export interface FieldOpsRepository {
  load(): Promise<Database>;
  rescheduleVisit(db: Database, input: RescheduleInput): Promise<Database>;
  setVisitStatus(db: Database, visitId: string, status: VisitStatus): Promise<Database>;
  sendOnMyWay(db: Database, visitId: string): Promise<{ db: Database; message: string }>;
  toggleChecklist(db: Database, itemId: string, actorId: string): Promise<Database>;
  addPhoto(db: Database, visitId: string, kind: Photo["kind"]): Promise<Database>;
  saveSignature(
    db: Database,
    visitId: string,
    signedName: string,
    dataUrl: string,
  ): Promise<Database>;
  createCustomer(db: Database, input: NewCustomerInput): Promise<Database>;
  addPriceBookLine(db: Database, optionId: string, priceBookItemId: string): Promise<Database>;
  addAssembly(db: Database, optionId: string, assemblyId: string): Promise<Database>;
  updateLine(
    db: Database,
    lineId: string,
    patch: { qty?: number; unitPriceCents?: number },
  ): Promise<Database>;
  removeLine(db: Database, lineId: string, actorId: string): Promise<Database>;
  trashJob(db: Database, jobId: string, actorId: string): Promise<Database>;
  trashChecklistItem(db: Database, itemId: string, actorId: string): Promise<Database>;
  restoreTrash(db: Database, trashId: string): Promise<Database>;
  emptyTrash(db: Database): Promise<Database>;
  addJobChecklistItem(db: Database, checklistId: string, label: string, actorId: string): Promise<Database>;
  rewordJobChecklistItem(db: Database, itemId: string, label: string, actorId: string): Promise<Database>;
  moveJobChecklistItem(db: Database, itemId: string, direction: -1 | 1, actorId: string): Promise<Database>;
  saveChecklistTemplate(
    db: Database,
    input: {
      templateId: string | null;
      brandId: string;
      name: string;
      jobType: string;
      note: string;
      items: { label: string; required: boolean; needsPhoto: boolean }[];
      actorId: string;
    },
  ): Promise<Database>;
  setLargeDeleteThreshold(db: Database, cents: number): Promise<Database>;
  selectOption(db: Database, estimateId: string, optionId: string): Promise<Database>;
  sendEstimate(db: Database, estimateId: string): Promise<Database>;
  approveEstimate(db: Database, estimateId: string): Promise<Database>;
  requestAiSuggestions(db: Database, estimateId: string): Promise<Database>;
  acceptAiProposal(db: Database, proposalId: string, optionId: string): Promise<Database>;
  dismissAiProposal(db: Database, proposalId: string): Promise<Database>;
  convertEstimateToInvoice(
    db: Database,
    estimateId: string,
  ): Promise<{ db: Database; invoiceId: string }>;
  recordPayment(db: Database, input: RecordPaymentInput): Promise<Database>;
  updatePayment(db: Database, input: UpdatePaymentInput): Promise<Database>;
  voidPayment(db: Database, paymentId: string): Promise<Database>;
  updateJobNotes(db: Database, jobId: string, notes: string): Promise<Database>;
  setPaymentRemote(db: Database, paymentId: string, remoteId: string): Promise<Database>;
  setReminder(db: Database, reminderId: string, enabled: boolean): Promise<Database>;
}

export type { PaymentMethod };
