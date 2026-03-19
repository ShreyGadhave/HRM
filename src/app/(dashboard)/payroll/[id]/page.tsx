type PayrollDetailsPageProps = { params: Promise<{ id: string }> };

export default async function PayrollDetailsPage({ params }: PayrollDetailsPageProps) {
  const { id } = await params;
  return <div>Payroll details placeholder: {id}</div>;
}
