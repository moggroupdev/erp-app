"use client";

import { useSearchParams } from "next/navigation";
import ReceptionForm from "../components/reception-form";

export default function Page() {
  const searchParams = useSearchParams();
  const contractId = searchParams.get("contractId");

  return <ReceptionForm mode="create" initialContractId={contractId} />;
}
