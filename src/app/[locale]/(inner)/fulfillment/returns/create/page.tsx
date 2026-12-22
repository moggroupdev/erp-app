"use client";

import { useSearchParams } from "next/navigation";
import ReturnForm from "../components/return-form";

export default function Page() {
  const searchParams = useSearchParams();
  const contractId = searchParams.get("contractId");

  return <ReturnForm mode="create" initialContractId={contractId} />;
}
