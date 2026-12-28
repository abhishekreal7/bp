import { redirect } from "next/navigation";

export default function RefundRedirect() {
  redirect("/terms#refunds");
}
