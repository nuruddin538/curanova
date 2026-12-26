import PaymentResult from "@/components/payment/payment-result";

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    tran_id?: string;
  }>;
}) {
  const params = await searchParams;

  return <PaymentResult result="success" transactionId={params.tran_id} />;
}
