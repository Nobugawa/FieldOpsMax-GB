export function confirmPaymentText(input: {
  method: "check" | "cash";
  checkNumber: string;
  amountLabel: string;
  invoiceNumber: string;
}): string {
  if (input.method === "check") {
    return `Record check #${input.checkNumber.trim()} for ${input.amountLabel} on ${input.invoiceNumber}?`;
  }
  return `Record cash for ${input.amountLabel} on ${input.invoiceNumber}?`;
}

export function countsAsPaid(payment: { status: string; voidedAt?: string | null }): boolean {
  return payment.status === "succeeded" && !payment.voidedAt;
}
