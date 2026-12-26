import PaymentResult from "@/components/payment/payment-result";

export default async function PaymentCancelPage({
  searchParams,
}: {
  searchParams: Promise<{
    tran_id?: string;
  }>;
}) {
  const params = await searchParams;

  return <PaymentResult result="cancel" transactionId={params.tran_id} />;
}
