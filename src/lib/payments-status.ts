export type ProcessorStatus = {
  configured: boolean;
  testMode: boolean;
  message: string;
};

export function interpretCheckoutStatus(result: { data: unknown; error: { message: string } | null }): ProcessorStatus {
  if (result.error) {
    return { configured: false, testMode: false, message: "Payments not set up" };
  }
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {};
  if (data.configured !== true) {
    return { configured: false, testMode: false, message: typeof data.message === "string" ? data.message : "Payments not set up" };
  }
  return { configured: true, testMode: data.testMode === true, message: "" };
}

export const SQUARE_STATUS: ProcessorStatus = {
  configured: false,
  testMode: false,
  message: "Square is not connected.",
};
