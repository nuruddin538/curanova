import DoctorProfileClient from "./doctor-profile-client";

interface DoctorProfilePageProps {
  params: Promise<{ doctorId: string }>;
}

export default async function DoctorProfilePage({
  params,
}: DoctorProfilePageProps) {
  const { doctorId } = await params;
  return <DoctorProfileClient doctorId={doctorId} />;
}
