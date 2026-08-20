import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Client, type IClient } from "@/lib/models/client";
import { buildAad, decryptSecret, encryptSecret } from "@/lib/vault";
import type { ClientDto } from "@/lib/admin/types";

/** Credential VALUES never leave this module except via revealCredential. */
function toDto(c: IClient): ClientDto {
  return {
    id: c._id.toString(),
    productKey: c.productKey,
    name: c.name,
    phone: c.phone,
    email: c.email,
    city: c.city,
    notes: c.notes,
    active: c.active,
    credentials: c.credentials.map((cred) => ({
      id: cred._id.toString(),
      label: cred.label,
      username: cred.username,
      createdAt: cred.createdAt.toISOString(),
    })),
    createdAt: c.createdAt.toISOString(),
  };
}

export async function listClients(productKey?: string): Promise<ClientDto[]> {
  await connectDB();
  const query = productKey ? { productKey } : {};
  const rows = await Client.find(query)
    .sort({ createdAt: -1 })
    .lean<IClient[]>();
  return rows.map(toDto);
}

export async function createClient(input: {
  productKey: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  notes: string;
}): Promise<ClientDto> {
  await connectDB();
  const created = await Client.create(input);
  return toDto(created.toObject());
}

export async function updateClient(
  id: string,
  patch: Partial<{
    name: string;
    phone: string;
    email: string;
    city: string;
    notes: string;
    active: boolean;
    productKey: string;
  }>
): Promise<ClientDto | null> {
  await connectDB();
  const updated = await Client.findByIdAndUpdate(
    id,
    { $set: patch },
    { new: true, runValidators: true }
  ).lean<IClient>();
  return updated ? toDto(updated) : null;
}

export async function deleteClient(id: string): Promise<boolean> {
  await connectDB();
  const res = await Client.deleteOne({ _id: id });
  return res.deletedCount === 1;
}

export async function addCredential(
  clientId: string,
  input: { label: string; username: string; secret: string }
): Promise<ClientDto | null> {
  await connectDB();
  const credId = new mongoose.Types.ObjectId();
  const secretEnc = encryptSecret(
    input.secret,
    buildAad([clientId, credId.toString()])
  );
  const updated = await Client.findByIdAndUpdate(
    clientId,
    {
      $push: {
        credentials: {
          _id: credId,
          label: input.label,
          username: input.username,
          secretEnc,
          createdAt: new Date(),
        },
      },
    },
    { new: true, runValidators: true }
  ).lean<IClient>();
  return updated ? toDto(updated) : null;
}

export async function removeCredential(
  clientId: string,
  credentialId: string
): Promise<ClientDto | null> {
  await connectDB();
  const updated = await Client.findByIdAndUpdate(
    clientId,
    { $pull: { credentials: { _id: credentialId } } },
    { new: true }
  ).lean<IClient>();
  return updated ? toDto(updated) : null;
}

export async function revealCredential(
  clientId: string,
  credentialId: string
): Promise<{ label: string; username: string; secret: string } | null> {
  await connectDB();
  const client = await Client.findById(clientId).lean<IClient>();
  const cred = client?.credentials.find(
    (c) => c._id.toString() === credentialId
  );
  if (!client || !cred) return null;
  const secret = decryptSecret(
    cred.secretEnc,
    buildAad([clientId, credentialId])
  );
  return { label: cred.label, username: cred.username, secret };
}
