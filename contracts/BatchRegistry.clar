(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-BATCH-ID u101)
(define-constant ERR-INVALID-HASH u102)
(define-constant ERR-INVALID-NAME u103)
(define-constant ERR-INVALID-EXPIRY u104)
(define-constant ERR-INVALID-METADATA u105)
(define-constant ERR-BATCH-ALREADY-EXISTS u106)
(define-constant ERR-BATCH-NOT-FOUND u107)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u109)
(define-constant ERR-INVALID-QUANTITY u110)
(define-constant ERR-MAX-BATCHES-EXCEEDED u111)

(define-data-var next-batch-id uint u0)
(define-data-var max-batches uint u5000)
(define-data-var registration-fee uint u500)
(define-data-var authority-contract (optional principal) none)

(define-map batches
  { batch-id: (string-ascii 32) }
  { hash: (buff 32), manufacturer: principal, name: (string-ascii 100), expiry: uint, metadata: (string-ascii 256), quantity: uint, registered-at: uint }
)

(define-map batches-by-hash (buff 32) { batch-id: (string-ascii 32) })

(define-read-only (get-batch (batch-id (string-ascii 32)))
  (map-get? batches { batch-id: batch-id })
)

(define-read-only (is-batch-registered (hash (buff 32)))
  (is-some (map-get? batches-by-hash hash))
)

(define-private (validate-batch-id (id (string-ascii 32)))
  (if (and (> (len id) u0) (<= (len id) u32)) (ok true) (err ERR-INVALID-BATCH-ID))
)

(define-private (validate-hash (h (buff 32)))
  (if (is-eq (len h) u32) (ok true) (err ERR-INVALID-HASH))
)

(define-private (validate-name (n (string-ascii 100)))
  (if (and (> (len n) u0) (<= (len n) u100)) (ok true) (err ERR-INVALID-NAME))
)

(define-private (validate-expiry (e uint))
  (if (> e block-height) (ok true) (err ERR-INVALID-EXPIRY))
)

(define-private (validate-metadata (m (string-ascii 256)))
  (if (<= (len m) u256) (ok true) (err ERR-INVALID-METADATA))
)

(define-private (validate-quantity (q uint))
  (if (> q u0) (ok true) (err ERR-INVALID-QUANTITY))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78)) (ok true) (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (asserts! (not (is-eq contract-principal 'SP000000000000000000002Q6VF78)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-registration-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set registration-fee new-fee)
    (ok true)
  )
)

(define-public (register-batch
  (batch-id (string-ascii 32))
  (hash (buff 32))
  (name (string-ascii 100))
  (expiry uint)
  (metadata (string-ascii 256))
  (quantity uint)
)
  (let (
      (next-id (var-get next-batch-id))
      (current-max (var-get max-batches))
      (authority (var-get authority-contract))
    )
    (asserts! (< next-id current-max) (err ERR-MAX-BATCHES-EXCEEDED))
    (asserts! (> (len batch-id) u0) (err ERR-INVALID-BATCH-ID))
    (asserts! (<= (len batch-id) u32) (err ERR-INVALID-BATCH-ID))
    (asserts! (is-eq (len hash) u32) (err ERR-INVALID-HASH))
    (asserts! (> (len name) u0) (err ERR-INVALID-NAME))
    (asserts! (<= (len name) u100) (err ERR-INVALID-NAME))
    (asserts! (> expiry block-height) (err ERR-INVALID-EXPIRY))
    (asserts! (<= (len metadata) u256) (err ERR-INVALID-METADATA))
    (asserts! (> quantity u0) (err ERR-INVALID-QUANTITY))
    (asserts! (is-none (map-get? batches { batch-id: batch-id })) (err ERR-BATCH-ALREADY-EXISTS))
    (asserts! (is-none (map-get? batches-by-hash hash)) (err ERR-BATCH-ALREADY-EXISTS))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get registration-fee) tx-sender authority-recipient))
    )
    (map-set batches { batch-id: batch-id }
      { hash: hash, manufacturer: tx-sender, name: name, expiry: expiry, metadata: metadata, quantity: quantity, registered-at: block-height }
    )
    (map-set batches-by-hash hash { batch-id: batch-id })
    (var-set next-batch-id (+ next-id u1))
    (print { event: "batch-registered", id: batch-id })
    (ok batch-id)
  )
)

(define-public (update-batch
  (batch-id (string-ascii 32))
  (update-name (string-ascii 100))
  (update-quantity uint)
  (update-metadata (string-ascii 256))
)
  (let ((batch (map-get? batches { batch-id: batch-id })))
    (match batch
      b
      (begin
        (asserts! (is-eq (get manufacturer b) tx-sender) (err ERR-NOT-AUTHORIZED))
        (asserts! (> (len update-name) u0) (err ERR-INVALID-NAME))
        (asserts! (<= (len update-name) u100) (err ERR-INVALID-NAME))
        (asserts! (> update-quantity u0) (err ERR-INVALID-QUANTITY))
        (asserts! (<= (len update-metadata) u256) (err ERR-INVALID-METADATA))
        (map-set batches { batch-id: batch-id }
          {
            hash: (get hash b),
            manufacturer: (get manufacturer b),
            name: update-name,
            expiry: (get expiry b),
            metadata: update-metadata,
            quantity: update-quantity,
            registered-at: (get registered-at b)
          }
        )
        (print { event: "batch-updated", id: batch-id })
        (ok true)
      )
      (err ERR-BATCH-NOT-FOUND)
    )
  )
)

(define-public (get-batch-count)
  (ok (var-get next-batch-id))
)