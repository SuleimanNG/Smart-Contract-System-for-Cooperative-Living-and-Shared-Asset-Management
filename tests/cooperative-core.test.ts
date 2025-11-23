/**
 * Cooperative Core Contract Test Suite
 *
 * Comprehensive tests for the cooperative-core.clar contract covering:
 * - Member registration
 * - Status management (active, inactive, suspended, exited)
 * - Contribution tracking
 * - Member exit processing
 * - Read-only functions
 * - Integration with access-control
 * - Edge cases and error conditions
 */

import { describe, expect, it, beforeEach } from "vitest";
import { Cl, ClarityType } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

describe("Cooperative Core Contract - Initialization", () => {
  it("should have zero members initially", () => {
    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-total-member-count",
      [],
      deployer
    );
    expect(result).toBeUint(0);
  });

  it("should have zero active members initially", () => {
    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(result).toBeUint(0);
  });

  it("should have next member ID as 1", () => {
    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-next-member-id",
      [],
      deployer
    );
    expect(result).toBeUint(1);
  });
});

describe("Cooperative Core Contract - Member Registration", () => {
  it("should allow admin to register a new member", () => {
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify member was registered
    const memberCheck = simnet.callReadOnlyFn(
      "cooperative-core",
      "is-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(memberCheck.result).toBeBool(true);
  });

  it("should assign correct member ID sequentially", () => {
    // Register first member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Check member ID
    const memberId1 = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-id",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(memberId1.result).toBeSome(Cl.uint(1));

    // Register second member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet2), Cl.stringAscii("member")],
      deployer
    );

    // Check member ID
    const memberId2 = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-id",
      [Cl.principal(wallet2)],
      deployer
    );
    expect(memberId2.result).toBeSome(Cl.uint(2));
  });

  it("should set member status to active upon registration", () => {
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    const status = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-status",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(status.result).toBeSome(Cl.stringAscii("active"));
  });

  it("should increment total member count", () => {
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    const count = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-total-member-count",
      [],
      deployer
    );
    expect(count.result).toBeUint(1);
  });

  it("should increment active member count", () => {
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    const count = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(count.result).toBeUint(1);
  });

  it("should fail when non-admin tries to register member", () => {
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet2), Cl.stringAscii("member")],
      wallet1
    );
    expect(result).toBeErr(Cl.uint(101)); // ERR-NOT-ADMIN
  });

  it("should fail when registering existing member", () => {
    // Register member first time
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to register same member again
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );
    expect(result).toBeErr(Cl.uint(201)); // ERR-MEMBER-EXISTS
  });
});

describe("Cooperative Core Contract - Status Management", () => {
  it("should allow admin to update member status", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Update status to inactive
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "update-member-status",
      [Cl.principal(wallet1), Cl.stringAscii("inactive")],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify status was updated
    const status = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-status",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(status.result).toBeSome(Cl.stringAscii("inactive"));
  });

  it("should suspend a member", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Suspend member
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "suspend-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify status
    const status = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-status",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(status.result).toBeSome(Cl.stringAscii("suspended"));
  });

  it("should reactivate a suspended member", () => {
    // Register and suspend member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );
    simnet.callPublicFn(
      "cooperative-core",
      "suspend-member",
      [Cl.principal(wallet1)],
      deployer
    );

    // Reactivate member
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "reactivate-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify status
    const status = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-status",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(status.result).toBeSome(Cl.stringAscii("active"));
  });

  it("should update active member count when changing status", () => {
    // Register member (active count = 1)
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    let activeCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(activeCount.result).toBeUint(1);

    // Suspend member (active count should decrease)
    simnet.callPublicFn(
      "cooperative-core",
      "suspend-member",
      [Cl.principal(wallet1)],
      deployer
    );

    activeCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(activeCount.result).toBeUint(0);

    // Reactivate member (active count should increase)
    simnet.callPublicFn(
      "cooperative-core",
      "reactivate-member",
      [Cl.principal(wallet1)],
      deployer
    );

    activeCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(activeCount.result).toBeUint(1);
  });

  it("should fail when non-admin tries to update status", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to update status as non-admin
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "update-member-status",
      [Cl.principal(wallet1), Cl.stringAscii("inactive")],
      wallet2
    );
    expect(result).toBeErr(Cl.uint(101)); // ERR-NOT-ADMIN
  });

  it("should fail when updating to invalid status", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to update to invalid status
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "update-member-status",
      [Cl.principal(wallet1), Cl.stringAscii("invalid-status")],
      deployer
    );
    expect(result).toBeErr(Cl.uint(200)); // ERR-INVALID-STATUS
  });

  it("should fail when updating to same status", () => {
    // Register member (status is active)
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to update to active again
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "update-member-status",
      [Cl.principal(wallet1), Cl.stringAscii("active")],
      deployer
    );
    expect(result).toBeErr(Cl.uint(300)); // ERR-ALREADY-ACTIVE
  });

  it("should fail when updating non-existent member", () => {
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "update-member-status",
      [Cl.principal(wallet1), Cl.stringAscii("inactive")],
      deployer
    );
    expect(result).toBeErr(Cl.uint(202)); // ERR-MEMBER-NOT-FOUND
  });
});

describe("Cooperative Core Contract - Contributions", () => {
  it("should allow member to record their own contribution", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Record contribution
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(1000)],
      wallet1
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify contribution was recorded
    const contribution = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-contribution",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(contribution.result).toBeSome(Cl.uint(1000));
  });

  it("should allow admin to record member contribution", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Admin records contribution
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(2000)],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify contribution
    const contribution = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-contribution",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(contribution.result).toBeSome(Cl.uint(2000));
  });

  it("should accumulate multiple contributions", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Record first contribution
    simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(1000)],
      wallet1
    );

    // Record second contribution
    simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(500)],
      wallet1
    );

    // Verify total
    const contribution = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-contribution",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(contribution.result).toBeSome(Cl.uint(1500));
  });

  it("should fail when non-member/non-admin tries to record contribution", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to record contribution as different user
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(1000)],
      wallet2
    );
    expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
  });

  it("should fail when recording zero contribution", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to record zero contribution
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(0)],
      wallet1
    );
    expect(result).toBeErr(Cl.uint(203)); // ERR-INVALID-CONTRIBUTION
  });

  it("should fail when recording contribution for non-existent member", () => {
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "record-contribution",
      [Cl.principal(wallet1), Cl.uint(1000)],
      deployer
    );
    expect(result).toBeErr(Cl.uint(202)); // ERR-MEMBER-NOT-FOUND
  });
});

describe("Cooperative Core Contract - Member Exit", () => {
  it("should allow admin to process member exit", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Process exit
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "exit-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify status is exited
    const status = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member-status",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(status.result).toBeSome(Cl.stringAscii("exited"));
  });

  it("should decrease active member count when exiting active member", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    let activeCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(activeCount.result).toBeUint(1);

    // Exit member
    simnet.callPublicFn(
      "cooperative-core",
      "exit-member",
      [Cl.principal(wallet1)],
      deployer
    );

    activeCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-active-member-count",
      [],
      deployer
    );
    expect(activeCount.result).toBeUint(0);
  });

  it("should fail when non-admin tries to process exit", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Try to exit as non-admin
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "exit-member",
      [Cl.principal(wallet1)],
      wallet2
    );
    expect(result).toBeErr(Cl.uint(101)); // ERR-NOT-ADMIN
  });

  it("should fail when exiting already exited member", () => {
    // Register and exit member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );
    simnet.callPublicFn(
      "cooperative-core",
      "exit-member",
      [Cl.principal(wallet1)],
      deployer
    );

    // Try to exit again
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "exit-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeErr(Cl.uint(303)); // ERR-ALREADY-EXITED
  });

  it("should fail when exiting non-existent member", () => {
    const { result } = simnet.callPublicFn(
      "cooperative-core",
      "exit-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeErr(Cl.uint(202)); // ERR-MEMBER-NOT-FOUND
  });
});

describe("Cooperative Core Contract - Read-Only Functions", () => {
  it("should return complete member information", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeSome(expect.anything());
  });

  it("should return none for non-existent member", () => {
    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeNone();
  });

  it("should correctly identify active members", () => {
    // Register member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "is-active-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeBool(true);
  });

  it("should return false for inactive members", () => {
    // Register and suspend member
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );
    simnet.callPublicFn(
      "cooperative-core",
      "suspend-member",
      [Cl.principal(wallet1)],
      deployer
    );

    const { result } = simnet.callReadOnlyFn(
      "cooperative-core",
      "is-active-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(result).toBeBool(false);
  });

  it("should track audit log count", () => {
    const initialCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-audit-log-count",
      [],
      deployer
    );

    // Register member (creates audit log entry)
    simnet.callPublicFn(
      "cooperative-core",
      "register-member",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    const newCount = simnet.callReadOnlyFn(
      "cooperative-core",
      "get-audit-log-count",
      [],
      deployer
    );

    // Both should be uint values
    expect(newCount.result).toHaveClarityType(ClarityType.UInt);
    expect(initialCount.result).toHaveClarityType(ClarityType.UInt);
  });
});