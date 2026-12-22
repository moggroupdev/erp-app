"use client";

import { useParams } from "next/navigation";
import ReturnForm from "../../components/return-form";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ReturnForm mode="edit" returnId={id} />;
}
