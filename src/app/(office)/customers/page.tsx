import type { Metadata } from "next";
import { CustomerList } from "@/components/customers/customer-book";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return <CustomerList />;
}
