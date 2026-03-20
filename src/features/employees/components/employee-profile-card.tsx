import Link from "next/link";
import { Mail, Phone, ShieldAlert, SquarePen } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type EmployeeProfileCardProps = {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  employeeNumber: string;
  designation: string;
  department: string;
  status: string;
  email?: string | null;
  phone?: string | null;
  canTerminate: boolean;
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function EmployeeProfileCard({
  id,
  fullName,
  avatarUrl,
  employeeNumber,
  designation,
  department,
  status,
  email,
  phone,
  canTerminate,
}: EmployeeProfileCardProps) {
  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Avatar size="lg" className="size-[120px]">
            <AvatarImage src={avatarUrl ?? undefined} alt={fullName} />
            <AvatarFallback>{initials(fullName)}</AvatarFallback>
          </Avatar>
          <h2 className="text-2xl font-semibold">{fullName}</h2>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant="outline">{designation}</Badge>
            <Badge variant="outline">{department}</Badge>
          </div>
          <Badge variant="secondary" className="capitalize">
            <span className="mr-1.5 inline-block size-2 rounded-full bg-current" />
            {status.replaceAll("_", " ")}
          </Badge>
          <p className="text-xs text-muted-foreground">{employeeNumber}</p>
        </div>

        <div className="space-y-2 text-sm">
          {email ? (
            <a href={`mailto:${email}`} className="flex items-center gap-2 hover:underline">
              <Mail className="size-4" />
              {email}
            </a>
          ) : null}
          {phone ? (
            <a href={`tel:${phone}`} className="flex items-center gap-2 hover:underline">
              <Phone className="size-4" />
              {phone}
            </a>
          ) : null}
        </div>

        <div className="space-y-2">
          <Link href={`/employees/${id}/edit`} className={`${buttonVariants({ variant: "default" })} w-full`}>
            <SquarePen className="size-4" />
            Edit Profile
          </Link>

          {canTerminate ? (
            <Button variant="destructive" className="w-full">
              <ShieldAlert className="size-4" />
              Terminate Employee
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
