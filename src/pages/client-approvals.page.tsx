import { useParams } from "react-router";
import { ProofDetail, ProofsList } from "./proofs.page";

export default function ClientApprovalsPage() {
  const { id } = useParams();
  return id ? <ProofDetail portal /> : <ProofsList portal />;
}
