import { describe, it, expect, beforeEach } from "vitest";
import { stringAsciiCV, buffCV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_BATCH_ID = 101;
const ERR_INVALID_HASH = 102;
const ERR_INVALID_NAME = 103;
const ERR_INVALID_EXPIRY = 104;
const ERR_INVALID_METADATA = 105;
const ERR_BATCH_ALREADY_EXISTS = 106;
const ERR_BATCH_NOT_FOUND = 107;
const ERR_AUTHORITY_NOT_VERIFIED = 109;
const ERR_INVALID_QUANTITY = 110;

interface Batch {
  hash: Buffer;
  manufacturer: string;
  name: string;
  expiry: number;
  metadata: string;
  quantity: number;
  registeredAt: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class BatchRegistryMock {
  state: {
    nextBatchId: number;
    maxBatches: number;
    registrationFee: number;
    authorityContract: string | null;
    batches: Map<string, Batch>;
    batchesByHash: Map<string, string>;
  } = {
    nextBatchId: 0,
    maxBatches: 5000,
    registrationFee: 500,
    authorityContract: null,
    batches: new Map(),
    batchesByHash: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  authorities: Set<string> = new Set(["ST1TEST"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  reset() {
    this.state = {
      nextBatchId: 0,
      maxBatches: 5000,
      registrationFee: 500,
      authorityContract: null,
      batches: new Map(),
      batchesByHash: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.authorities = new Set(["ST1TEST"]);
    this.stxTransfers = [];
  }

  isVerifiedAuthority(principal: string): Result<boolean> {
    return { ok: true, value: this.authorities.has(principal) };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") return { ok: false, value: false };
    if (this.state.authorityContract !== null) return { ok: false, value: false };
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setRegistrationFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.registrationFee = newFee;
    return { ok: true, value: true };
  }

  registerBatch(
    batchId: string,
    hash: Buffer,
    name: string,
    expiry: number,
    metadata: string,
    quantity: number
  ): Result<string> {
    if (this.state.nextBatchId >= this.state.maxBatches) return { ok: false, value: ERR_MAX_BATCHES_EXCEEDED };
    if (!batchId || batchId.length > 32) return { ok: false, value: ERR_INVALID_BATCH_ID };
    if (hash.length !== 32) return { ok: false, value: ERR_INVALID_HASH };
    if (!name || name.length > 100) return { ok: false, value: ERR_INVALID_NAME };
    if (expiry <= this.blockHeight) return { ok: false, value: ERR_INVALID_EXPIRY };
    if (metadata.length > 256) return { ok: false, value: ERR_INVALID_METADATA };
    if (quantity <= 0) return { ok: false, value: ERR_INVALID_QUANTITY };
    if (!this.isVerifiedAuthority(this.caller).value) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.batches.has(batchId) || this.state.batchesByHash.has(hash.toString("hex")))
      return { ok: false, value: ERR_BATCH_ALREADY_EXISTS };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.registrationFee, from: this.caller, to: this.state.authorityContract });
    const batch: Batch = { hash, manufacturer: this.caller, name, expiry, metadata, quantity, registeredAt: this.blockHeight };
    this.state.batches.set(batchId, batch);
    this.state.batchesByHash.set(hash.toString("hex"), batchId);
    this.state.nextBatchId++;
    return { ok: true, value: batchId };
  }

  updateBatch(batchId: string, updateName: string, updateQuantity: number, updateMetadata: string): Result<boolean> {
    const batch = this.state.batches.get(batchId);
    if (!batch) return { ok: false, value: false };
    if (batch.manufacturer !== this.caller) return { ok: false, value: false };
    if (!updateName || updateName.length > 100) return { ok: false, value: false };
    if (updateQuantity <= 0) return { ok: false, value: false };
    if (updateMetadata.length > 256) return { ok: false, value: false };
    const updated: Batch = { ...batch, name: updateName, quantity: updateQuantity, metadata: updateMetadata, registeredAt: batch.registeredAt };
    this.state.batches.set(batchId, updated);
    return { ok: true, value: true };
  }

  getBatch(batchId: string): Batch | null {
    return this.state.batches.get(batchId) || null;
  }

  getBatchCount(): Result<number> {
    return { ok: true, value: this.state.nextBatchId };
  }

  checkBatchExistence(hash: Buffer): Result<boolean> {
    return { ok: true, value: this.state.batchesByHash.has(hash.toString("hex")) };
  }
}

describe("BatchRegistry", () => {
  let contract: BatchRegistryMock;

  beforeEach(() => {
    contract = new BatchRegistryMock();
    contract.reset();
  });

  it("registers a batch successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 1);
    const result = contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    expect(result.ok).toBe(true);
    expect(result.value).toBe("BATCH1");
    const batch = contract.getBatch("BATCH1");
    expect(batch?.name).toBe("Vaccine");
    expect(batch?.quantity).toBe(500);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects duplicate batch ID", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 1);
    contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    const result = contract.registerBatch("BATCH1", Buffer.alloc(32, 2), "Antibiotic", 1000, "Lot 002", 300);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_BATCH_ALREADY_EXISTS);
  });

  it("rejects invalid hash", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(31);
    const result = contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_HASH);
  });

  it("rejects non-authorized caller", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.caller = "ST3FAKE";
    contract.authorities = new Set();
    const hash = Buffer.alloc(32, 1);
    const result = contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects batch registration without authority contract", () => {
    const hash = Buffer.alloc(32, 1);
    const result = contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("updates a batch successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 1);
    contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    const result = contract.updateBatch("BATCH1", "Updated Vaccine", 600, "Updated Lot 002");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const batch = contract.getBatch("BATCH1");
    expect(batch?.name).toBe("Updated Vaccine");
    expect(batch?.quantity).toBe(600);
    expect(batch?.metadata).toBe("Updated Lot 002");
  });

  it("rejects update for non-existent batch", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.updateBatch("BATCH99", "Vaccine", 500, "Pfizer Lot 001");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets registration fee successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.registrationFee).toBe(1000);
  });

  it("returns correct batch count", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash1 = Buffer.alloc(32, 1);
    const hash2 = Buffer.alloc(32, 2);
    contract.registerBatch("BATCH1", hash1, "Vaccine", 1000, "Pfizer Lot 001", 500);
    contract.registerBatch("BATCH2", hash2, "Antibiotic", 1000, "Lot 002", 300);
    const result = contract.getBatchCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks batch existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 1);
    contract.registerBatch("BATCH1", hash, "Vaccine", 1000, "Pfizer Lot 001", 500);
    const result = contract.checkBatchExistence(hash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
  });
});