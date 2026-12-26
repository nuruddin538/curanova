import PaymentCheckoutClient from "./payment-checkout-client";

export default async function PaymentCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{
    appointmentId?: string;
  }>;
}) {
  const params = await searchParams;

  return <PaymentCheckoutClient appointmentId={params.appointmentId ?? ""} />;
}
