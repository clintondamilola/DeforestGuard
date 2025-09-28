import { describe, it, expect, beforeEach } from "vitest";
import { buffCV, stringUtf8CV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_THRESHOLD = 101;
const ERR_INVALID_LOSS_PERCENT = 102;
const ERR_INVALID_COORDINATES = 103;
const ERR_INVALID_DATA_HASH = 104;
const ERR_INVALID_ZONE_ID = 105;
const ERR_ALERT_ALREADY_EXISTS = 106;
const ERR_ALERT_NOT_FOUND = 107;
const ERR_INVALID_SEVERITY = 110;
const ERR_INVALID_ALERT_TYPE = 111;
const ERR_INVALID_FUND_AMOUNT = 112;
const ERR_INVALID_RESOLUTION = 118;
const ERR_INVALID_CONFIDENCE = 119;
const ERR_INVALID_DATA_SOURCE = 120;
const ERR_MAX_ALERTS_EXCEEDED = 114;
const ERR_INVALID_UPDATE_PARAM = 113;
const ERR_AUTHORITY_NOT_VERIFIED = 109;

interface Alert {
  dataHash: Uint8Array;
  coordinates: string;
  lossPercent: number;
  timestamp: number;
  zoneId: number;
  severity: number;
  alertType: string;
  fundAmount: number;
  status: boolean;
  resolution: number;
  confidence: number;
  dataSource: string;
}

interface AlertUpdate {
  updateLossPercent: number;
  updateSeverity: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class AlertSystemMock {
  state: {
    nextAlertId: number;
    maxAlerts: number;
    defaultThreshold: number;
    authorityContract: string | null;
    oracleContract: string;
    treasuryContract: string;
    alertFee: number;
    alerts: Map<number, Alert>;
    alertUpdates: Map<number, AlertUpdate>;
    alertsByHash: Map<string, number>;
  } = {
    nextAlertId: 0,
    maxAlerts: 10000,
    defaultThreshold: 5,
    authorityContract: null,
    oracleContract: "SP000000000000000000002Q6VF78",
    treasuryContract: "SP000000000000000000002Q6VF78",
    alertFee: 100,
    alerts: new Map(),
    alertUpdates: new Map(),
    alertsByHash: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "SP1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];
  contractCalls: Array<{ contract: string; method: string; args: any[] }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextAlertId: 0,
      maxAlerts: 10000,
      defaultThreshold: 5,
      authorityContract: null,
      oracleContract: "SP000000000000000000002Q6VF78",
      treasuryContract: "SP000000000000000000002Q6VF78",
      alertFee: 100,
      alerts: new Map(),
      alertUpdates: new Map(),
      alertsByHash: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "SP1TEST";
    this.stxTransfers = [];
    this.contractCalls = [];
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setDefaultThreshold(newThreshold: number): Result<boolean> {
    if (newThreshold <= 0 || newThreshold > 100) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (this.caller !== this.state.authorityContract) return { ok: false, value: false };
    this.state.defaultThreshold = newThreshold;
    return { ok: true, value: true };
  }

  setAlertFee(newFee: number): Result<boolean> {
    if (newFee < 0) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (this.caller !== this.state.authorityContract) return { ok: false, value: false };
    this.state.alertFee = newFee;
    return { ok: true, value: true };
  }

  setOracleContract(newOracle: string): Result<boolean> {
    if (newOracle === "SP000000000000000000002Q6VF78") return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (this.caller !== this.state.authorityContract) return { ok: false, value: false };
    this.state.oracleContract = newOracle;
    return { ok: true, value: true };
  }

  setTreasuryContract(newTreasury: string): Result<boolean> {
    if (newTreasury === "SP000000000000000000002Q6VF78") return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (this.caller !== this.state.authorityContract) return { ok: false, value: false };
    this.state.treasuryContract = newTreasury;
    return { ok: true, value: true };
  }

  analyzeData(
    dataHash: Uint8Array,
    coordinates: string,
    lossPercent: number,
    zoneId: number,
    severity: number,
    alertType: string,
    fundAmount: number,
    resolution: number,
    confidence: number,
    dataSource: string
  ): Result<number> {
    if (this.state.nextAlertId >= this.state.maxAlerts) return { ok: false, value: ERR_MAX_ALERTS_EXCEEDED };
    if (dataHash.length !== 32) return { ok: false, value: ERR_INVALID_DATA_HASH };
    if (!coordinates || coordinates.length > 100) return { ok: false, value: ERR_INVALID_COORDINATES };
    if (lossPercent > 100) return { ok: false, value: ERR_INVALID_LOSS_PERCENT };
    if (zoneId <= 0) return { ok: false, value: ERR_INVALID_ZONE_ID };
    if (severity < 1 || severity > 5) return { ok: false, value: ERR_INVALID_SEVERITY };
    if (!["deforestation", "illegal-logging", "fire"].includes(alertType)) return { ok: false, value: ERR_INVALID_ALERT_TYPE };
    if (fundAmount <= 0) return { ok: false, value: ERR_INVALID_FUND_AMOUNT };
    if (resolution <= 0 || resolution > 100) return { ok: false, value: ERR_INVALID_RESOLUTION };
    if (confidence < 0 || confidence > 100) return { ok: false, value: ERR_INVALID_CONFIDENCE };
    if (!dataSource || dataSource.length > 100) return { ok: false, value: ERR_INVALID_DATA_SOURCE };
    if (this.caller !== this.state.oracleContract) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const hashKey = dataHash.toString();
    if (this.state.alertsByHash.has(hashKey)) return { ok: false, value: ERR_ALERT_ALREADY_EXISTS };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };
    if (lossPercent <= this.state.defaultThreshold) return { ok: true, value: 0 };

    this.stxTransfers.push({ amount: this.state.alertFee, from: this.caller, to: this.state.authorityContract });
    this.contractCalls.push({ contract: this.state.treasuryContract, method: "release-funds", args: [zoneId, fundAmount] });

    const id = this.state.nextAlertId;
    const alert: Alert = {
      dataHash,
      coordinates,
      lossPercent,
      timestamp: this.blockHeight,
      zoneId,
      severity,
      alertType,
      fundAmount,
      status: true,
      resolution,
      confidence,
      dataSource,
    };
    this.state.alerts.set(id, alert);
    this.state.alertsByHash.set(hashKey, id);
    this.state.nextAlertId++;
    return { ok: true, value: id };
  }

  getAlert(id: number): Alert | null {
    return this.state.alerts.get(id) || null;
  }

  updateAlert(id: number, updateLossPercent: number, updateSeverity: number): Result<boolean> {
    const alert = this.state.alerts.get(id);
    if (!alert) return { ok: false, value: false };
    if (this.caller !== this.state.oracleContract) return { ok: false, value: false };
    if (updateLossPercent > 100) return { ok: false, value: false };
    if (updateSeverity < 1 || updateSeverity > 5) return { ok: false, value: false };

    const updated: Alert = {
      ...alert,
      lossPercent: updateLossPercent,
      severity: updateSeverity,
      timestamp: this.blockHeight,
    };
    this.state.alerts.set(id, updated);
    this.state.alertUpdates.set(id, {
      updateLossPercent,
      updateSeverity,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  verifyAlert(id: number): Result<Alert | null> {
    const alert = this.getAlert(id);
    return { ok: !!alert, value: alert };
  }

  getAlertCount(): Result<number> {
    return { ok: true, value: this.state.nextAlertId };
  }

  checkAlertExistence(dataHash: Uint8Array): Result<boolean> {
    return { ok: true, value: this.state.alertsByHash.has(dataHash.toString()) };
  }
}

describe("AlertSystemContract", () => {
  let contract: AlertSystemMock;

  beforeEach(() => {
    contract = new AlertSystemMock();
    contract.reset();
  });

  it("analyzes data and triggers alert successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const alert = contract.getAlert(0);
    expect(alert?.coordinates).toBe("40.7128N,74.0060W");
    expect(alert?.lossPercent).toBe(10);
    expect(alert?.zoneId).toBe(1);
    expect(alert?.severity).toBe(3);
    expect(alert?.alertType).toBe("deforestation");
    expect(alert?.fundAmount).toBe(500);
    expect(alert?.resolution).toBe(80);
    expect(alert?.confidence).toBe(90);
    expect(alert?.dataSource).toBe("NASA");
    expect(contract.stxTransfers).toEqual([{ amount: 100, from: "SP000000000000000000002Q6VF78", to: "SP2TEST" }]);
    expect(contract.contractCalls).toEqual([{ contract: "SP000000000000000000002Q6VF78", method: "release-funds", args: [1, 500] }]);
  });

  it("does not trigger alert if below threshold", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      4,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    expect(contract.getAlert(0)).toBeNull();
    expect(contract.stxTransfers).toEqual([]);
    expect(contract.contractCalls).toEqual([]);
  });

  it("rejects duplicate data hash", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    const result = contract.analyzeData(
      dataHash,
      "41.8781N,87.6298W",
      15,
      2,
      4,
      "illegal-logging",
      1000,
      90,
      95,
      "ESA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALERT_ALREADY_EXISTS);
  });

  it("rejects non-oracle caller", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP3FAKE";
    const dataHash = new Uint8Array(32).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects analysis without authority contract", () => {
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid loss percent", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      101,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LOSS_PERCENT);
  });

  it("rejects invalid alert type", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "invalid",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_ALERT_TYPE);
  });

  it("updates an alert successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    const result = contract.updateAlert(0, 15, 4);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const alert = contract.getAlert(0);
    expect(alert?.lossPercent).toBe(15);
    expect(alert?.severity).toBe(4);
    const update = contract.state.alertUpdates.get(0);
    expect(update?.updateLossPercent).toBe(15);
    expect(update?.updateSeverity).toBe(4);
    expect(update?.updater).toBe("SP000000000000000000002Q6VF78");
  });

  it("rejects update for non-existent alert", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const result = contract.updateAlert(99, 15, 4);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-oracle", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    contract.caller = "SP3FAKE";
    const result = contract.updateAlert(0, 15, 4);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets alert fee successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP2TEST";
    const result = contract.setAlertFee(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.alertFee).toBe(200);
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(contract.stxTransfers).toEqual([{ amount: 200, from: "SP000000000000000000002Q6VF78", to: "SP2TEST" }]);
  });

  it("rejects alert fee change without authority contract", () => {
    const result = contract.setAlertFee(200);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct alert count", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash1 = new Uint8Array(32).fill(1);
    const dataHash2 = new Uint8Array(32).fill(2);
    contract.analyzeData(
      dataHash1,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    contract.analyzeData(
      dataHash2,
      "41.8781N,87.6298W",
      15,
      2,
      4,
      "illegal-logging",
      1000,
      90,
      95,
      "ESA"
    );
    const result = contract.getAlertCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks alert existence correctly", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    const result = contract.checkAlertExistence(dataHash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const fakeHash = new Uint8Array(32).fill(3);
    const result2 = contract.checkAlertExistence(fakeHash);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("verifies alert successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    const result = contract.verifyAlert(0);
    expect(result.ok).toBe(true);
    expect(result.value?.lossPercent).toBe(10);
  });

  it("rejects verify for non-existent alert", () => {
    contract.setAuthorityContract("SP2TEST");
    const result = contract.verifyAlert(99);
    expect(result.ok).toBe(false);
    expect(result.value).toBeNull();
  });

  it("sets default threshold successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP2TEST";
    const result = contract.setDefaultThreshold(10);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.defaultThreshold).toBe(10);
  });

  it("rejects invalid default threshold", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP2TEST";
    const result = contract.setDefaultThreshold(101);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets oracle contract successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP2TEST";
    const result = contract.setOracleContract("SP3NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.oracleContract).toBe("SP3NEW");
  });

  it("sets treasury contract successfully", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP2TEST";
    const result = contract.setTreasuryContract("SP4NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.treasuryContract).toBe("SP4NEW");
  });

  it("rejects analysis with max alerts exceeded", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    contract.state.maxAlerts = 1;
    const dataHash1 = new Uint8Array(32).fill(1);
    contract.analyzeData(
      dataHash1,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    const dataHash2 = new Uint8Array(32).fill(2);
    const result = contract.analyzeData(
      dataHash2,
      "41.8781N,87.6298W",
      15,
      2,
      4,
      "illegal-logging",
      1000,
      90,
      95,
      "ESA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_ALERTS_EXCEEDED);
  });
  
  it("rejects invalid data hash length", () => {
    contract.setAuthorityContract("SP2TEST");
    contract.caller = "SP000000000000000000002Q6VF78";
    const dataHash = new Uint8Array(31).fill(1);
    const result = contract.analyzeData(
      dataHash,
      "40.7128N,74.0060W",
      10,
      1,
      3,
      "deforestation",
      500,
      80,
      90,
      "NASA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DATA_HASH);
  });
});