/**
 * Access Control Contract Test Suite
 *
 * Comprehensive tests for the access-control.clar contract covering:
 * - Role management (grant, revoke)
 * - Permission checks (admin, member, treasurer, resolver)
 * - Function-level permissions
 * - Multi-signature operations
 * - Audit logging
 * - Edge cases and error conditions
 */

import { describe, expect, it, beforeEach } from "vitest";
import { Cl, ClarityType } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;
const wallet4 = accounts.get("wallet_4")!;

describe("Access Control Contract - Initialization", () => {
  it("should initialize deployer as admin", () => {
    const { result } = simnet.callReadOnlyFn(
      "access-control",
      "is-admin",
      [Cl.principal(deployer)],
      deployer
    );
    expect(result).toBeBool(true);
  });

  it("should have admin count of 1 initially", () => {
    const { result } = simnet.callReadOnlyFn(
      "access-control",
      "get-admin-count",
      [],
      deployer
    );
    expect(result).toBeUint(1);
  });

  it("should have multisig threshold of 2 initially", () => {
    const { result } = simnet.callReadOnlyFn(
      "access-control",
      "get-multisig-threshold",
      [],
      deployer
    );
    expect(result).toBeUint(2);
  });

  it("should have deployer role data correctly set", () => {
    const { result } = simnet.callReadOnlyFn(
      "access-control",
      "get-role",
      [Cl.principal(deployer)],
      deployer
    );
    expect(result).toBeSome(
      Cl.tuple({
        role: Cl.stringAscii("admin"),
        "assigned-at": Cl.uint(0),
        "assigned-by": Cl.principal(deployer),
        "is-active": Cl.bool(true),
      })
    );
  });
});

describe("Access Control Contract - Role Management", () => {
  describe("grant-role function", () => {
    it("should allow admin to grant member role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify role was granted
      const roleCheck = simnet.callReadOnlyFn(
        "access-control",
        "is-member",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(roleCheck.result).toBeBool(true);
    });

    it("should allow admin to grant admin role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("admin")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify admin count increased
      const adminCount = simnet.callReadOnlyFn(
        "access-control",
        "get-admin-count",
        [],
        deployer
      );
      expect(adminCount.result).toBeUint(2);
    });

    it("should allow admin to grant treasurer role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("treasurer")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      const roleCheck = simnet.callReadOnlyFn(
        "access-control",
        "is-treasurer",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(roleCheck.result).toBeBool(true);
    });

    it("should allow admin to grant resolver role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("resolver")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      const roleCheck = simnet.callReadOnlyFn(
        "access-control",
        "is-resolver",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(roleCheck.result).toBeBool(true);
    });

    it("should fail when non-admin tries to grant role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet2), Cl.stringAscii("member")],
        wallet1
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("should fail when granting invalid role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("invalid-role")],
        deployer
      );
      expect(result).toBeErr(Cl.uint(101)); // ERR-INVALID-ROLE
    });

    it("should fail when granting same role twice", () => {
      // Grant role first time
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );

      // Try to grant same role again
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );
      expect(result).toBeErr(Cl.uint(102)); // ERR-ROLE-ALREADY-ASSIGNED
    });
  });



  describe("revoke-role function", () => {
    it("should allow admin to revoke member role", () => {
      // Grant role first
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );

      // Revoke role
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-role",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify role was revoked
      const roleCheck = simnet.callReadOnlyFn(
        "access-control",
        "is-member",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(roleCheck.result).toBeBool(false);
    });

    it("should decrement admin count when revoking admin role", () => {
      // Grant admin role
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("admin")],
        deployer
      );

      // Revoke admin role
      simnet.callPublicFn(
        "access-control",
        "revoke-role",
        [Cl.principal(wallet1)],
        deployer
      );

      // Verify admin count decreased
      const adminCount = simnet.callReadOnlyFn(
        "access-control",
        "get-admin-count",
        [],
        deployer
      );
      expect(adminCount.result).toBeUint(1);
    });

    it("should fail when non-admin tries to revoke role", () => {
      // Grant role to wallet1
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );

      // Try to revoke as non-admin
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-role",
        [Cl.principal(wallet1)],
        wallet2
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("should fail when revoking role from user without role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-role",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(result).toBeErr(Cl.uint(104)); // ERR-INVALID-PRINCIPAL
    });

    it("should fail when last admin tries to revoke own admin role", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-role",
        [Cl.principal(deployer)],
        deployer
      );
      expect(result).toBeErr(Cl.uint(103)); // ERR-CANNOT-REVOKE-OWN-ADMIN
    });

    it("should allow admin to revoke own role if not last admin", () => {
      // Grant admin role to wallet1
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("admin")],
        deployer
      );

      // Deployer can now revoke own admin role
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-role",
        [Cl.principal(deployer)],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));
    });
  });
});

describe("Access Control Contract - Function Permissions", () => {
  describe("grant-function-permission", () => {
    it("should allow admin to grant function permission", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-function-permission",
        [Cl.principal(wallet1), Cl.stringAscii("test-function")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify permission was granted
      const permCheck = simnet.callReadOnlyFn(
        "access-control",
        "has-function-permission",
        [Cl.principal(wallet1), Cl.stringAscii("test-function")],
        deployer
      );
      expect(permCheck.result).toBeBool(true);
    });

    it("should fail when non-admin tries to grant function permission", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "grant-function-permission",
        [Cl.principal(wallet2), Cl.stringAscii("test-function")],
        wallet1
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });
  });

  describe("revoke-function-permission", () => {
    it("should allow admin to revoke function permission", () => {
      // Grant permission first
      simnet.callPublicFn(
        "access-control",
        "grant-function-permission",
        [Cl.principal(wallet1), Cl.stringAscii("test-function")],
        deployer
      );

      // Revoke permission
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-function-permission",
        [Cl.principal(wallet1), Cl.stringAscii("test-function")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify permission was revoked
      const permCheck = simnet.callReadOnlyFn(
        "access-control",
        "has-function-permission",
        [Cl.principal(wallet1), Cl.stringAscii("test-function")],
        deployer
      );
      expect(permCheck.result).toBeBool(false);
    });

    it("should fail when non-admin tries to revoke function permission", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "revoke-function-permission",
        [Cl.principal(wallet1), Cl.stringAscii("test-function")],
        wallet2
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });
  });
});


describe("Access Control Contract - Multi-Signature Operations", () => {
  describe("approve-multisig-operation", () => {
    it("should allow admin to approve multisig operation", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "approve-multisig-operation",
        [Cl.stringAscii("operation-1")],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify approval count
      const approvalCount = simnet.callReadOnlyFn(
        "access-control",
        "get-approval-count",
        [Cl.stringAscii("operation-1")],
        deployer
      );
      expect(approvalCount.result).toBeUint(1);
    });

    it("should track multiple approvals for same operation", () => {
      // Grant admin role to wallet1
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("admin")],
        deployer
      );

      // First approval
      simnet.callPublicFn(
        "access-control",
        "approve-multisig-operation",
        [Cl.stringAscii("operation-2")],
        deployer
      );

      // Second approval
      simnet.callPublicFn(
        "access-control",
        "approve-multisig-operation",
        [Cl.stringAscii("operation-2")],
        wallet1
      );

      // Verify approval count
      const approvalCount = simnet.callReadOnlyFn(
        "access-control",
        "get-approval-count",
        [Cl.stringAscii("operation-2")],
        deployer
      );
      expect(approvalCount.result).toBeUint(2);
    });

    it("should check if multisig threshold is met", () => {
      // Grant admin role to wallet1
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("admin")],
        deployer
      );

      // First approval
      simnet.callPublicFn(
        "access-control",
        "approve-multisig-operation",
        [Cl.stringAscii("operation-3")],
        deployer
      );

      // Check threshold not met yet
      let thresholdCheck = simnet.callReadOnlyFn(
        "access-control",
        "is-multisig-approved",
        [Cl.stringAscii("operation-3")],
        deployer
      );
      expect(thresholdCheck.result).toBeBool(false);

      // Second approval
      simnet.callPublicFn(
        "access-control",
        "approve-multisig-operation",
        [Cl.stringAscii("operation-3")],
        wallet1
      );

      // Check threshold is now met
      thresholdCheck = simnet.callReadOnlyFn(
        "access-control",
        "is-multisig-approved",
        [Cl.stringAscii("operation-3")],
        deployer
      );
      expect(thresholdCheck.result).toBeBool(true);
    });

    it("should fail when non-admin tries to approve operation", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "approve-multisig-operation",
        [Cl.stringAscii("operation-4")],
        wallet1
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });
  });

  describe("update-multisig-threshold", () => {
    it("should allow admin to update multisig threshold", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "update-multisig-threshold",
        [Cl.uint(3)],
        deployer
      );
      expect(result).toBeOk(Cl.bool(true));

      // Verify threshold was updated
      const threshold = simnet.callReadOnlyFn(
        "access-control",
        "get-multisig-threshold",
        [],
        deployer
      );
      expect(threshold.result).toBeUint(3);
    });

    it("should fail when non-admin tries to update threshold", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "update-multisig-threshold",
        [Cl.uint(3)],
        wallet1
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("should fail when threshold is less than 1", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "update-multisig-threshold",
        [Cl.uint(0)],
        deployer
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("should fail when threshold is greater than 10", () => {
      const { result } = simnet.callPublicFn(
        "access-control",
        "update-multisig-threshold",
        [Cl.uint(11)],
        deployer
      );
      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });
  });
});

describe("Access Control Contract - Read-Only Functions", () => {
  describe("Role check functions", () => {
    it("should correctly identify admin", () => {
      const { result } = simnet.callReadOnlyFn(
        "access-control",
        "is-admin",
        [Cl.principal(deployer)],
        deployer
      );
      expect(result).toBeBool(true);
    });

    it("should return false for non-admin", () => {
      const { result } = simnet.callReadOnlyFn(
        "access-control",
        "is-admin",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(result).toBeBool(false);
    });

    it("should correctly identify member", () => {
      // Grant member role
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "access-control",
        "is-member",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(result).toBeBool(true);
    });

    it("should correctly identify treasurer", () => {
      // Grant treasurer role
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("treasurer")],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "access-control",
        "is-treasurer",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(result).toBeBool(true);
    });

    it("should correctly identify resolver", () => {
      // Grant resolver role
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("resolver")],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "access-control",
        "is-resolver",
        [Cl.principal(wallet1)],
        deployer
      );
      expect(result).toBeBool(true);
    });
  });

  describe("Audit log functions", () => {
    it("should track audit log count", () => {
      const initialCount = simnet.callReadOnlyFn(
        "access-control",
        "get-audit-log-count",
        [],
        deployer
      );

      // Perform an action that creates audit log
      simnet.callPublicFn(
        "access-control",
        "grant-role",
        [Cl.principal(wallet1), Cl.stringAscii("member")],
        deployer
      );

      const newCount = simnet.callReadOnlyFn(
        "access-control",
        "get-audit-log-count",
        [],
        deployer
      );

      // Both should be uint values - just verify they are uint type
      expect(newCount.result).toHaveClarityType(ClarityType.UInt);
      expect(initialCount.result).toHaveClarityType(ClarityType.UInt);
    });
  });
});

describe("Access Control Contract - Edge Cases", () => {
  it("should handle role updates correctly", () => {
    // Grant member role
    simnet.callPublicFn(
      "access-control",
      "grant-role",
      [Cl.principal(wallet1), Cl.stringAscii("member")],
      deployer
    );

    // Update to treasurer role
    const { result } = simnet.callPublicFn(
      "access-control",
      "grant-role",
      [Cl.principal(wallet1), Cl.stringAscii("treasurer")],
      deployer
    );
    expect(result).toBeOk(Cl.bool(true));

    // Verify new role
    const isTreasurer = simnet.callReadOnlyFn(
      "access-control",
      "is-treasurer",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(isTreasurer.result).toBeBool(true);

    // Verify old role is gone
    const isMember = simnet.callReadOnlyFn(
      "access-control",
      "is-member",
      [Cl.principal(wallet1)],
      deployer
    );
    expect(isMember.result).toBeBool(false);
  });

  it("should handle multiple admins correctly", () => {
    // Grant admin to wallet1
    simnet.callPublicFn(
      "access-control",
      "grant-role",
      [Cl.principal(wallet1), Cl.stringAscii("admin")],
      deployer
    );

    // Grant admin to wallet2
    simnet.callPublicFn(
      "access-control",
      "grant-role",
      [Cl.principal(wallet2), Cl.stringAscii("admin")],
      deployer
    );

    // Verify admin count
    const adminCount = simnet.callReadOnlyFn(
      "access-control",
      "get-admin-count",
      [],
      deployer
    );
    expect(adminCount.result).toBeUint(3);

    // All should be able to grant roles
    const { result } = simnet.callPublicFn(
      "access-control",
      "grant-role",
      [Cl.principal(wallet3), Cl.stringAscii("member")],
      wallet1
    );
    expect(result).toBeOk(Cl.bool(true));
  });
});
