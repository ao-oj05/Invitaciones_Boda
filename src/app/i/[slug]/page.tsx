import Invitation from "@/components/Invitation";

export const instant = false;

export default async function GuestInvitation({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Invitation slug={slug} />;
}
