import { PrismaClient } from "@prisma/client";
export const db = new PrismaClient();
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
