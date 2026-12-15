"use client";

import { useParams } from "next/navigation";
import ReceptionForm from "../../components/reception-form";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ReceptionForm mode="edit" receptionId={id} />;
}
