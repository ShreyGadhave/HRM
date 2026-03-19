type LeaveDetailsPageProps = { params: Promise<{ id: string }> };

export default async function LeaveDetailsPage({ params }: LeaveDetailsPageProps) {
  const { id } = await params;
  return <div>Leave details placeholder: {id}</div>;
}
