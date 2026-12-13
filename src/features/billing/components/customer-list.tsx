"use client";

import { Pencil, UserPlus } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCustomers } from "@/features/billing/api/billing.queries";
import { formatDecimal } from "@/features/inventory/utils/decimal";

export function CustomerList() {
  const customers = useCustomers();
  const rows = customers.data?.data ?? [];

  return (
    <section className="grid w-full gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground">
            A bill uses one saved customer. The details are copied when the bill is approved.
          </p>
        </div>
        <Link href="/customers/new" className={buttonVariants()}>
          <UserPlus />
          Add customer
        </Link>
      </div>
      {customers.isPending ? <TableSkeleton label="Loading customers" /> : null}
      {customers.data && rows.length === 0 ? (
        <p className="rounded-none border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          No customers yet.
        </p>
      ) : null}
      {rows.length > 0 ? (
        <div className="rounded-none border border-border bg-card shadow-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead className="text-right">Due</TableHead>
                <TableHead className="w-24 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">
                    <Link href={`/customers/${customer.id}`} className="hover:text-brand-blue">
                      {customer.name}
                    </Link>
                  </TableCell>
                  <TableCell>{customer.phone || "—"}</TableCell>
                  <TableCell>{customer.state || "—"}</TableCell>
                  <TableCell className="whitespace-normal">{customer.address || "—"}</TableCell>
                  <TableCell>{customer.gstin || "—"}</TableCell>
                  <TableCell className="text-right">{formatDecimal(customer.outstanding, 2)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/customers/${customer.id}`}>
                        <Pencil />
                        Edit
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </section>
  );
}
