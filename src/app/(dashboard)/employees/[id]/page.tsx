type EmployeeProfilePageProps = { params: Promise<{ id: string }> };

export default async function EmployeeProfilePage({ params }: EmployeeProfilePageProps) {
  const { id } = await params;
  return <div>Employee profile placeholder: {id}</div>;
}
