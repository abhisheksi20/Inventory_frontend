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
import { useSuppliers } from "@/features/billing/api/billing.queries";

export function SupplierList() {
  const suppliers = useSuppliers();
  const rows = suppliers.data?.data ?? [];

  return (
    <section className="grid w-full gap-5">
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
                <TableHead>Address</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead className="w-24 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell className="font-medium">
                    <Link href={`/suppliers/${supplier.id}`} className="hover:text-brand-blue">
                      {supplier.name}
                    </Link>
                  </TableCell>
                  <TableCell>{supplier.phone || "—"}</TableCell>
                  <TableCell>{supplier.state || "—"}</TableCell>
                  <TableCell className="whitespace-normal">{supplier.address || "—"}</TableCell>
                  <TableCell>{supplier.gstin || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/suppliers/${supplier.id}`}>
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