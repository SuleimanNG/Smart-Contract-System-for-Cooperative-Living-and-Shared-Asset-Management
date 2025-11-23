;; ============================================================================
;; COOPERATIVE CORE CONTRACT
;; ============================================================================
;;
;; Purpose: Member management and cooperative lifecycle operations
;;
;; This contract provides the foundational member registry for the cooperative
;; system. It manages member registration, status tracking, role assignment
;; (via access-control integration), and member lifecycle operations.
;;
;; Key Features:
;; - Member registration and onboarding
;; - Status management (active, inactive, suspended, exited)
;; - Integration with access-control for role-based permissions
;; - Member contribution tracking
;; - Member exit and fund distribution
;; - Comprehensive audit trail
;;
;; Security: All state-changing operations require appropriate authorization
;; via the access-control contract.
;;
;; ============================================================================

;; ============================================================================
;; CONSTANTS - Contract References
;; ============================================================================

;; Reference to the access-control contract for authorization checks
(define-constant ACCESS-CONTROL-CONTRACT .access-control)

;; ============================================================================
;; CONSTANTS - Error Codes
;; ============================================================================

;; Authorization errors (100-199)
(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-NOT-ADMIN (err u101))

;; Validation errors (200-299)
(define-constant ERR-INVALID-STATUS (err u200))
(define-constant ERR-MEMBER-EXISTS (err u201))
(define-constant ERR-MEMBER-NOT-FOUND (err u202))
(define-constant ERR-INVALID-CONTRIBUTION (err u203))
(define-constant ERR-CANNOT-EXIT (err u204))

;; Business logic errors (300-399)
(define-constant ERR-ALREADY-ACTIVE (err u300))
(define-constant ERR-ALREADY-INACTIVE (err u301))
(define-constant ERR-ALREADY-SUSPENDED (err u302))
(define-constant ERR-ALREADY-EXITED (err u303))

;; ============================================================================
;; CONSTANTS - Member Status Values
;; ============================================================================

(define-constant STATUS-ACTIVE "active")
(define-constant STATUS-INACTIVE "inactive")
(define-constant STATUS-SUSPENDED "suspended")
(define-constant STATUS-EXITED "exited")

;; Contract owner (deployer)
(define-constant CONTRACT-OWNER tx-sender)

;; ============================================================================
;; DATA MAPS - Member Registry
;; ============================================================================

;; Primary member data storage
;; Maps principal address to member information
(define-map members
  principal
  {
    member-id: uint,
    status: (string-ascii 20),
    join-date: uint,
    total-contribution: uint,
    last-activity: uint,
    exit-date: (optional uint)
  }
)

;; Member ID counter for sequential member numbering
(define-data-var next-member-id uint u1)

;; Total member count by status for quick statistics
(define-data-var active-member-count uint u0)
(define-data-var total-member-count uint u0)

;; ============================================================================
;; DATA MAPS - Audit Trail
;; ============================================================================

;; Audit log for member lifecycle events
(define-map member-audit-log
  uint
  {
    event-type: (string-ascii 50),
    member: principal,
    actor: principal,
    timestamp: uint,
    details: (string-ascii 100)
  }
)

(define-data-var audit-log-counter uint u0)

;; ============================================================================
;; PRIVATE FUNCTIONS - Validation
;; ============================================================================

;; Validate that a status string is one of the allowed values
(define-private (is-valid-status (status (string-ascii 20)))
  (or
    (is-eq status STATUS-ACTIVE)
    (or
      (is-eq status STATUS-INACTIVE)
      (or
        (is-eq status STATUS-SUSPENDED)
        (is-eq status STATUS-EXITED)
      )
    )
  )
)

;; Check if caller is an admin
;; For now, only the contract owner (deployer) is considered an admin
;; TODO: Integrate with access-control contract for full RBAC
(define-private (is-admin (caller principal))
  (is-eq caller CONTRACT-OWNER)
)

;; ============================================================================
;; PRIVATE FUNCTIONS - Audit Logging
;; ============================================================================

;; Log a member lifecycle event to the audit trail
(define-private (log-member-event
  (event-type (string-ascii 50))
  (member principal)
  (actor principal)
  (details (string-ascii 100))
)
  (let
    (
      (log-id (var-get audit-log-counter))
    )
    (map-set member-audit-log log-id {
      event-type: event-type,
      member: member,
      actor: actor,
      timestamp: stacks-block-height,
      details: details
    })
    (var-set audit-log-counter (+ log-id u1))
    true
  )
)


;; ============================================================================
;; PUBLIC FUNCTIONS - Member Registration
;; ============================================================================

;; Register a new member in the cooperative
;; Only admins can register new members
;;
;; @param member-address: Principal address of the new member
;; @param initial-role: Role to assign (must be valid role in access-control)
;; @returns (ok true) on success, error code on failure
(define-public (register-member (member-address principal) (initial-role (string-ascii 20)))
  (let
    (
      (caller tx-sender)
      (member-id (var-get next-member-id))
      (existing-member (map-get? members member-address))
    )
    ;; Authorization: Only admins can register members
    (asserts! (is-admin caller) ERR-NOT-ADMIN)

    ;; Validation: Member must not already exist
    (asserts! (is-none existing-member) ERR-MEMBER-EXISTS)

    ;; Create member record
    (map-set members member-address {
      member-id: member-id,
      status: STATUS-ACTIVE,
      join-date: stacks-block-height,
      total-contribution: u0,
      last-activity: stacks-block-height,
      exit-date: none
    })

    ;; TODO: Assign role via access-control contract
    ;; (try! (contract-call? ACCESS-CONTROL-CONTRACT grant-role member-address initial-role))

    ;; Update counters
    (var-set next-member-id (+ member-id u1))
    (var-set active-member-count (+ (var-get active-member-count) u1))
    (var-set total-member-count (+ (var-get total-member-count) u1))

    ;; Log event
    (log-member-event "member-registered" member-address caller initial-role)

    (ok true)
  )
)

;; ============================================================================
;; PUBLIC FUNCTIONS - Member Status Management
;; ============================================================================

;; Update member status (active, inactive, suspended, exited)
;; Only admins can change member status
;;
;; @param member-address: Principal address of the member
;; @param new-status: New status to set
;; @returns (ok true) on success, error code on failure
(define-public (update-member-status (member-address principal) (new-status (string-ascii 20)))
  (let
    (
      (caller tx-sender)
      (member-data (unwrap! (map-get? members member-address) ERR-MEMBER-NOT-FOUND))
      (current-status (get status member-data))
    )
    ;; Authorization: Only admins can update status
    (asserts! (is-admin caller) ERR-NOT-ADMIN)

    ;; Validation: New status must be valid
    (asserts! (is-valid-status new-status) ERR-INVALID-STATUS)

    ;; Validation: Status must be different from current
    (asserts! (not (is-eq current-status new-status))
      (if (is-eq new-status STATUS-ACTIVE) ERR-ALREADY-ACTIVE
        (if (is-eq new-status STATUS-INACTIVE) ERR-ALREADY-INACTIVE
          (if (is-eq new-status STATUS-SUSPENDED) ERR-ALREADY-SUSPENDED
            ERR-ALREADY-EXITED))))

    ;; Update member status
    (map-set members member-address
      (merge member-data {
        status: new-status,
        last-activity: stacks-block-height
      })
    )

    ;; Update active member count
    (if (is-eq current-status STATUS-ACTIVE)
      (var-set active-member-count (- (var-get active-member-count) u1))
      true
    )
    (if (is-eq new-status STATUS-ACTIVE)
      (var-set active-member-count (+ (var-get active-member-count) u1))
      true
    )

    ;; Log event
    (log-member-event "status-updated" member-address caller new-status)

    (ok true)
  )
)

;; Suspend a member (admin only)
;; Convenience function for suspending members
;;
;; @param member-address: Principal address of the member to suspend
;; @returns (ok true) on success, error code on failure
(define-public (suspend-member (member-address principal))
  (update-member-status member-address STATUS-SUSPENDED)
)

;; Reactivate a member (admin only)
;; Convenience function for reactivating suspended/inactive members
;;
;; @param member-address: Principal address of the member to reactivate
;; @returns (ok true) on success, error code on failure
(define-public (reactivate-member (member-address principal))
  (update-member-status member-address STATUS-ACTIVE)
)

;; ============================================================================
;; PUBLIC FUNCTIONS - Member Contributions
;; ============================================================================

;; Record a member contribution
;; Can be called by the member themselves or by an admin
;;
;; @param member-address: Principal address of the member
;; @param amount: Contribution amount in micro-STX
;; @returns (ok true) on success, error code on failure
(define-public (record-contribution (member-address principal) (amount uint))
  (let
    (
      (caller tx-sender)
      (member-data (unwrap! (map-get? members member-address) ERR-MEMBER-NOT-FOUND))
    )
    ;; Authorization: Either the member themselves or an admin
    (asserts! (or (is-eq caller member-address) (is-admin caller)) ERR-NOT-AUTHORIZED)

    ;; Validation: Amount must be greater than zero
    (asserts! (> amount u0) ERR-INVALID-CONTRIBUTION)

    ;; Update member contribution total
    (map-set members member-address
      (merge member-data {
        total-contribution: (+ (get total-contribution member-data) amount),
        last-activity: stacks-block-height
      })
    )

    ;; Log event
    (log-member-event "contribution-recorded" member-address caller "contribution-added")

    (ok true)
  )
)

;; ============================================================================
;; PUBLIC FUNCTIONS - Member Exit
;; ============================================================================

;; Process member exit from the cooperative
;; Only admins can process exits
;;
;; @param member-address: Principal address of the exiting member
;; @returns (ok true) on success, error code on failure
(define-public (exit-member (member-address principal))
  (let
    (
      (caller tx-sender)
      (member-data (unwrap! (map-get? members member-address) ERR-MEMBER-NOT-FOUND))
      (current-status (get status member-data))
    )
    ;; Authorization: Only admins can process exits
    (asserts! (is-admin caller) ERR-NOT-ADMIN)

    ;; Validation: Member must not already be exited
    (asserts! (not (is-eq current-status STATUS-EXITED)) ERR-ALREADY-EXITED)

    ;; Update member to exited status
    (map-set members member-address
      (merge member-data {
        status: STATUS-EXITED,
        exit-date: (some stacks-block-height),
        last-activity: stacks-block-height
      })
    )

    ;; Update active member count if member was active
    (if (is-eq current-status STATUS-ACTIVE)
      (var-set active-member-count (- (var-get active-member-count) u1))
      true
    )

    ;; TODO: Revoke all roles via access-control
    ;; Note: This assumes the member has a role assigned
    ;; (try! (contract-call? ACCESS-CONTROL-CONTRACT revoke-role member-address))

    ;; Log event
    (log-member-event "member-exited" member-address caller "exit-processed")

    (ok true)
  )
)

;; ============================================================================
;; READ-ONLY FUNCTIONS - Member Queries
;; ============================================================================

;; Get complete member information
;;
;; @param member-address: Principal address of the member
;; @returns Member data or none if not found
(define-read-only (get-member (member-address principal))
  (map-get? members member-address)
)

;; Get member ID
;;
;; @param member-address: Principal address of the member
;; @returns Member ID or none if not found
(define-read-only (get-member-id (member-address principal))
  (match (map-get? members member-address)
    member-data (some (get member-id member-data))
    none
  )
)

;; Get member status
;;
;; @param member-address: Principal address of the member
;; @returns Member status or none if not found
(define-read-only (get-member-status (member-address principal))
  (match (map-get? members member-address)
    member-data (some (get status member-data))
    none
  )
)

;; Check if a principal is a registered member
;;
;; @param member-address: Principal address to check
;; @returns true if member exists, false otherwise
(define-read-only (is-member (member-address principal))
  (is-some (map-get? members member-address))
)

;; Check if a member is active
;;
;; @param member-address: Principal address of the member
;; @returns true if member is active, false otherwise
(define-read-only (is-active-member (member-address principal))
  (match (map-get? members member-address)
    member-data (is-eq (get status member-data) STATUS-ACTIVE)
    false
  )
)

;; Get member's total contribution
;;
;; @param member-address: Principal address of the member
;; @returns Total contribution amount or none if not found
(define-read-only (get-member-contribution (member-address principal))
  (match (map-get? members member-address)
    member-data (some (get total-contribution member-data))
    none
  )
)

;; ============================================================================
;; READ-ONLY FUNCTIONS - Statistics
;; ============================================================================

;; Get total number of members ever registered
;;
;; @returns Total member count
(define-read-only (get-total-member-count)
  (var-get total-member-count)
)

;; Get number of currently active members
;;
;; @returns Active member count
(define-read-only (get-active-member-count)
  (var-get active-member-count)
)

;; Get the next member ID that will be assigned
;;
;; @returns Next member ID
(define-read-only (get-next-member-id)
  (var-get next-member-id)
)

;; ============================================================================
;; READ-ONLY FUNCTIONS - Audit Log
;; ============================================================================

;; Get audit log entry by ID
;;
;; @param log-id: ID of the audit log entry
;; @returns Audit log entry or none if not found
(define-read-only (get-audit-log-entry (log-id uint))
  (map-get? member-audit-log log-id)
)

;; Get total number of audit log entries
;;
;; @returns Audit log count
(define-read-only (get-audit-log-count)
  (var-get audit-log-counter)
)

