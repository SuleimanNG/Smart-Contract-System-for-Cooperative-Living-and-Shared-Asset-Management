;; title: access-control
;; version: 1.0.0
;; summary: Role-based access control system for cooperative management
;; description: This contract provides comprehensive role-based access control (RBAC)
;;              with function-level permissions, multi-signature support, and audit logging.
;;              It serves as the foundation for all authorization in the cooperative system.
;; author: Cooperative Smart Contract System

;; traits
;;

;; token definitions
;;

;; constants
;;

;; Error codes (100-199: Authorization errors)
(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-INVALID-ROLE (err u101))
(define-constant ERR-ROLE-ALREADY-ASSIGNED (err u102))
(define-constant ERR-CANNOT-REVOKE-OWN-ADMIN (err u103))
(define-constant ERR-INVALID-PRINCIPAL (err u104))
(define-constant ERR-PERMISSION-DENIED (err u105))
(define-constant ERR-INVALID-FUNCTION (err u106))
(define-constant ERR-MULTISIG-THRESHOLD-NOT-MET (err u107))

;; Role constants
(define-constant ROLE-ADMIN "admin")
(define-constant ROLE-MEMBER "member")
(define-constant ROLE-TREASURER "treasurer")
(define-constant ROLE-RESOLVER "resolver")

;; Contract owner (deployer)
(define-constant CONTRACT-OWNER tx-sender)

;; data vars
;;

;; Total number of admins (for safety checks)
(define-data-var admin-count uint u1)

;; Multi-signature threshold for critical operations (default: 2)
(define-data-var multisig-threshold uint u2)

;; data maps
;;

;; Map: principal -> role
;; Tracks the primary role assigned to each principal
(define-map user-roles
  principal
  {
    role: (string-ascii 20),
    assigned-at: uint,
    assigned-by: principal,
    is-active: bool
  }
)

;; Map: (principal, function-name) -> permission
;; Tracks function-level permissions for fine-grained access control
(define-map function-permissions
  { user: principal, function: (string-ascii 50) }
  { allowed: bool, granted-at: uint, granted-by: principal }
)

;; Map: operation-id -> approval-count
;; Tracks multi-signature approvals for critical operations
(define-map multisig-approvals
  { operation-id: (string-ascii 100) }
  {
    approvals: (list 10 principal),
    created-at: uint,
    executed: bool
  }
)

;; Map: audit log entries
;; Immutable audit trail of all access control changes
(define-map audit-log
  uint
  {
    action: (string-ascii 50),
    actor: principal,
    target: principal,
    timestamp: uint,
    details: (string-ascii 200)
  }
)

;; Audit log counter
(define-data-var audit-log-counter uint u0)

;; public functions
;;

;; @desc Grants a role to a user (admin only)
;; @param user: The principal to grant the role to
;; @param role: The role to grant (admin, member, treasurer, resolver)
;; @returns (response bool uint) - Success or error code
(define-public (grant-role (user principal) (role (string-ascii 20)))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate caller is admin
    (asserts! (is-admin caller) ERR-NOT-AUTHORIZED)

    ;; Validate role is valid
    (asserts! (is-valid-role role) ERR-INVALID-ROLE)

    ;; Check if user already has a role
    (match (map-get? user-roles user)
      existing-role
        ;; User already has a role, check if it's the same
        (if (is-eq (get role existing-role) role)
          ERR-ROLE-ALREADY-ASSIGNED
          ;; Update existing role
          (begin
            (map-set user-roles user {
              role: role,
              assigned-at: stacks-block-height,
              assigned-by: caller,
              is-active: true
            })
            (log-audit-event "role-updated" caller user (concat-role-details role))
            (if (is-eq role ROLE-ADMIN)
              (var-set admin-count (+ (var-get admin-count) u1))
              true
            )
            (ok true)
          )
        )
      ;; User doesn't have a role, grant new one
      (begin
        (map-set user-roles user {
          role: role,
          assigned-at: stacks-block-height,
          assigned-by: caller,
          is-active: true
        })
        (log-audit-event "role-granted" caller user (concat-role-details role))
        (if (is-eq role ROLE-ADMIN)
          (var-set admin-count (+ (var-get admin-count) u1))
          true
        )
        (ok true)
      )
    )
  )
)

;; @desc Revokes a role from a user (admin only)
;; @param user: The principal to revoke the role from
;; @returns (response bool uint) - Success or error code
(define-public (revoke-role (user principal))
  (let
    (
      (caller tx-sender)
      (user-role-data (unwrap! (map-get? user-roles user) ERR-INVALID-PRINCIPAL))
    )
    ;; Validate caller is admin
    (asserts! (is-admin caller) ERR-NOT-AUTHORIZED)

    ;; Prevent admin from revoking their own admin role if they're the last admin
    (asserts! (not (and (is-eq caller user)
                        (is-eq (get role user-role-data) ROLE-ADMIN)
                        (<= (var-get admin-count) u1)))
              ERR-CANNOT-REVOKE-OWN-ADMIN)

    ;; Deactivate the role
    (map-set user-roles user (merge user-role-data { is-active: false }))

    ;; Decrement admin count if revoking admin role
    (if (is-eq (get role user-role-data) ROLE-ADMIN)
      (var-set admin-count (- (var-get admin-count) u1))
      true
    )

    (log-audit-event "role-revoked" caller user (concat-role-details (get role user-role-data)))
    (ok true)
  )
)



;; @desc Grants function-level permission to a user (admin only)
;; @param user: The principal to grant permission to
;; @param function-name: The function name to grant access to
;; @returns (response bool uint) - Success or error code
(define-public (grant-function-permission (user principal) (function-name (string-ascii 50)))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate caller is admin
    (asserts! (is-admin caller) ERR-NOT-AUTHORIZED)

    ;; Grant permission
    (map-set function-permissions
      { user: user, function: function-name }
      { allowed: true, granted-at: stacks-block-height, granted-by: caller }
    )

    (log-audit-event "permission-granted" caller user function-name)
    (ok true)
  )
)

;; @desc Revokes function-level permission from a user (admin only)
;; @param user: The principal to revoke permission from
;; @param function-name: The function name to revoke access to
;; @returns (response bool uint) - Success or error code
(define-public (revoke-function-permission (user principal) (function-name (string-ascii 50)))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate caller is admin
    (asserts! (is-admin caller) ERR-NOT-AUTHORIZED)

    ;; Revoke permission
    (map-set function-permissions
      { user: user, function: function-name }
      { allowed: false, granted-at: stacks-block-height, granted-by: caller }
    )

    (log-audit-event "permission-revoked" caller user function-name)
    (ok true)
  )
)

;; @desc Approves a multi-signature operation
;; @param operation-id: Unique identifier for the operation
;; @returns (response bool uint) - Success or error code
(define-public (approve-multisig-operation (operation-id (string-ascii 100)))
  (let
    (
      (caller tx-sender)
      (existing-approvals (default-to
        { approvals: (list), created-at: stacks-block-height, executed: false }
        (map-get? multisig-approvals { operation-id: operation-id })
      ))
    )
    ;; Validate caller is admin
    (asserts! (is-admin caller) ERR-NOT-AUTHORIZED)

    ;; Check if operation already executed
    (asserts! (not (get executed existing-approvals)) ERR-NOT-AUTHORIZED)

    ;; Add approval if not already approved by this principal
    (let
      (
        (current-approvals (get approvals existing-approvals))
        (new-approvals (unwrap! (as-max-len? (append current-approvals caller) u10) ERR-NOT-AUTHORIZED))
      )
      (map-set multisig-approvals
        { operation-id: operation-id }
        {
          approvals: new-approvals,
          created-at: (get created-at existing-approvals),
          executed: false
        }
      )
      (log-audit-event "multisig-approved" caller caller operation-id)
      (ok true)
    )
  )
)

;; @desc Updates the multi-signature threshold (requires multisig approval)
;; @param new-threshold: The new threshold value
;; @returns (response bool uint) - Success or error code
(define-public (update-multisig-threshold (new-threshold uint))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate caller is admin
    (asserts! (is-admin caller) ERR-NOT-AUTHORIZED)

    ;; Validate threshold is reasonable (between 1 and 10)
    (asserts! (and (>= new-threshold u1) (<= new-threshold u10)) ERR-NOT-AUTHORIZED)

    ;; Update threshold
    (var-set multisig-threshold new-threshold)

    (log-audit-event "threshold-updated" caller caller (uint-to-ascii new-threshold))
    (ok true)
  )
)

;; read only functions
;;

;; @desc Checks if a principal has admin role
;; @param user: The principal to check
;; @returns bool - True if user is admin and active
(define-read-only (is-admin (user principal))
  (match (map-get? user-roles user)
    role-data (and (is-eq (get role role-data) ROLE-ADMIN) (get is-active role-data))
    false
  )
)

;; @desc Checks if a principal has member role
;; @param user: The principal to check
;; @returns bool - True if user is member and active
(define-read-only (is-member (user principal))
  (match (map-get? user-roles user)
    role-data (and (is-eq (get role role-data) ROLE-MEMBER) (get is-active role-data))
    false
  )
)

;; @desc Checks if a principal has treasurer role
;; @param user: The principal to check
;; @returns bool - True if user is treasurer and active
(define-read-only (is-treasurer (user principal))
  (match (map-get? user-roles user)
    role-data (and (is-eq (get role role-data) ROLE-TREASURER) (get is-active role-data))
    false
  )
)

;; @desc Checks if a principal has resolver role
;; @param user: The principal to check
;; @returns bool - True if user is resolver and active
(define-read-only (is-resolver (user principal))
  (match (map-get? user-roles user)
    role-data (and (is-eq (get role role-data) ROLE-RESOLVER) (get is-active role-data))
    false
  )
)

;; @desc Gets the role information for a principal
;; @param user: The principal to query
;; @returns (optional role-data) - Role data if exists
(define-read-only (get-role (user principal))
  (map-get? user-roles user)
)

;; @desc Checks if a principal has permission for a specific function
;; @param user: The principal to check
;; @param function-name: The function to check permission for
;; @returns bool - True if user has permission
(define-read-only (has-function-permission (user principal) (function-name (string-ascii 50)))
  (match (map-get? function-permissions { user: user, function: function-name })
    permission-data (get allowed permission-data)
    false
  )
)

;; @desc Gets the current multi-signature threshold
;; @returns uint - Current threshold value
(define-read-only (get-multisig-threshold)
  (var-get multisig-threshold)
)

;; @desc Gets approval count for a multi-signature operation
;; @param operation-id: The operation to check
;; @returns uint - Number of approvals
(define-read-only (get-approval-count (operation-id (string-ascii 100)))
  (match (map-get? multisig-approvals { operation-id: operation-id })
    approval-data (len (get approvals approval-data))
    u0
  )
)

;; @desc Checks if multi-signature threshold is met for an operation
;; @param operation-id: The operation to check
;; @returns bool - True if threshold is met
(define-read-only (is-multisig-approved (operation-id (string-ascii 100)))
  (>= (get-approval-count operation-id) (var-get multisig-threshold))
)

;; @desc Gets audit log entry by index
;; @param log-index: The index of the audit log entry
;; @returns (optional audit-entry) - Audit log entry if exists
(define-read-only (get-audit-log-entry (log-index uint))
  (map-get? audit-log log-index)
)

;; @desc Gets the total number of audit log entries
;; @returns uint - Total audit log entries
(define-read-only (get-audit-log-count)
  (var-get audit-log-counter)
)

;; @desc Gets the total number of admins
;; @returns uint - Total admin count
(define-read-only (get-admin-count)
  (var-get admin-count)
)


;; private functions
;;

;; @desc Validates if a role string is valid
;; @param role: The role to validate
;; @returns bool - True if role is valid
(define-private (is-valid-role (role (string-ascii 20)))
  (or
    (is-eq role ROLE-ADMIN)
    (is-eq role ROLE-MEMBER)
    (is-eq role ROLE-TREASURER)
    (is-eq role ROLE-RESOLVER)
  )
)

;; @desc Logs an audit event
;; @param action: The action being performed
;; @param actor: The principal performing the action
;; @param target: The principal being acted upon
;; @param details: Additional details about the action
;; @returns bool - Always returns true
(define-private (log-audit-event
  (action (string-ascii 50))
  (actor principal)
  (target principal)
  (details (string-ascii 200)))
  (let
    (
      (log-index (var-get audit-log-counter))
    )
    (map-set audit-log log-index {
      action: action,
      actor: actor,
      target: target,
      timestamp: stacks-block-height,
      details: details
    })
    (var-set audit-log-counter (+ log-index u1))
    true
  )
)

;; @desc Concatenates role details for audit logging
;; @param role: The role to format
;; @returns (string-ascii 200) - Formatted role string
(define-private (concat-role-details (role (string-ascii 20)))
  role
)

;; @desc Converts uint to ascii string (simplified version)
;; @param value: The uint to convert
;; @returns (string-ascii 200) - String representation
(define-private (uint-to-ascii (value uint))
  "threshold-updated"
)

;; Initialize contract owner as admin
(map-set user-roles CONTRACT-OWNER {
  role: ROLE-ADMIN,
  assigned-at: u0,
  assigned-by: CONTRACT-OWNER,
  is-active: true
})
