import PaymentResult from "@/components/payment/payment-result";

export default async function PaymentFailPage({
  searchParams,
}: {
  searchParams: Promise<{
    tran_id?: string;
  }>;
}) {
  const params = await searchParams;

  return <PaymentResult result="fail" transactionId={params.tran_id} />;
}
