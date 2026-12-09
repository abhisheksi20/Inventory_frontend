"use client";

import { UserPlus } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listSuppliers } from "@/features/billing/api/billing.api";
import { useQuery } from "@tanstack/react-query";

export function SupplierList() {
  const suppliers = useQuery({
    queryKey: ["billing", "suppliers"],
    queryFn: listSuppliers,
  });
  const rows = suppliers.data?.data ?? [];

  return (
    <section className="mx-auto grid w-full max-w-5xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Suppliers</h1>
          <p className="text-sm text-muted-foreground">
            A purchase bill copies the supplier when it is confirmed.
          </p>
        </div>
        <Link href="/suppliers/new" className={buttonVariants()}>
          <UserPlus />
          Add supplier
        </Link>
      </div>
      {suppliers.isPending ? <TableSkeleton label="Loading suppliers" /> : null}
      {suppliers.data && rows.length === 0 ? (
        <p className="rounded-none border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          No suppliers yet.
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
                <TableHead>GSTIN</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell className="font-medium">{supplier.name}</TableCell>
                  <TableCell>{supplier.phone || "—"}</TableCell>
                  <TableCell>{supplier.state || "—"}</TableCell>
                  <TableCell>{supplier.gstin || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </section>
  );
}
