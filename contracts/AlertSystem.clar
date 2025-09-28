(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-THRESHOLD u101)
(define-constant ERR-INVALID-LOSS-PERCENT u102)
(define-constant ERR-INVALID-COORDINATES u103)
(define-constant ERR-INVALID-DATA-HASH u104)
(define-constant ERR-INVALID-ZONE-ID u105)
(define-constant ERR-ALERT-ALREADY-EXISTS u106)
(define-constant ERR-ALERT-NOT-FOUND u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u109)
(define-constant ERR-INVALID-SEVERITY u110)
(define-constant ERR-INVALID-ALERT-TYPE u111)
(define-constant ERR-INVALID-FUND-AMOUNT u112)
(define-constant ERR-INVALID-UPDATE-PARAM u113)
(define-constant ERR-MAX-ALERTS-EXCEEDED u114)
(define-constant ERR-INVALID-ORACLE-SOURCE u115)
(define-constant ERR-INVALID-RECIPIENT u116)
(define-constant ERR-INVALID-STATUS u117)
(define-constant ERR-INVALID-RESOLUTION u118)
(define-constant ERR-INVALID-CONFIDENCE u119)
(define-constant ERR-INVALID-DATA-SOURCE u120)

(define-data-var next-alert-id uint u0)
(define-data-var max-alerts uint u10000)
(define-data-var default-threshold uint u5)
(define-data-var authority-contract (optional principal) none)
(define-data-var oracle-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var treasury-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var alert-fee uint u100)

(define-map alerts
  uint
  {
    data-hash: (buff 32),
    coordinates: (string-utf8 100),
    loss-percent: uint,
    timestamp: uint,
    zone-id: uint,
    severity: uint,
    alert-type: (string-utf8 50),
    fund-amount: uint,
    status: bool,
    resolution: uint,
    confidence: uint,
    data-source: (string-utf8 100)
  }
)

(define-map alerts-by-hash
  (buff 32)
  uint)

(define-map alert-updates
  uint
  {
    update-loss-percent: uint,
    update-severity: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-alert (id uint))
  (map-get? alerts id)
)

(define-read-only (get-alert-updates (id uint))
  (map-get? alert-updates id)
)

(define-read-only (is-alert-registered (hash (buff 32)))
  (is-some (map-get? alerts-by-hash hash))
)

(define-private (validate-threshold (threshold uint))
  (if (and (> threshold u0) (<= threshold u100))
      (ok true)
      (err ERR-INVALID-THRESHOLD))
)

(define-private (validate-loss-percent (percent uint))
  (if (<= percent u100)
      (ok true)
      (err ERR-INVALID-LOSS-PERCENT))
)

(define-private (validate-coordinates (coords (string-utf8 100)))
  (if (and (> (len coords) u0) (<= (len coords) u100))
      (ok true)
      (err ERR-INVALID-COORDINATES))
)

(define-private (validate-data-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-DATA-HASH))
)

(define-private (validate-zone-id (zone uint))
  (if (> zone u0)
      (ok true)
      (err ERR-INVALID-ZONE-ID))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-severity (sev uint))
  (if (and (>= sev u1) (<= sev u5))
      (ok true)
      (err ERR-INVALID-SEVERITY))
)

(define-private (validate-alert-type (atype (string-utf8 50)))
  (if (or (is-eq atype "deforestation") (is-eq atype "illegal-logging") (is-eq atype "fire"))
      (ok true)
      (err ERR-INVALID-ALERT-TYPE))
)

(define-private (validate-fund-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-FUND-AMOUNT))
)

(define-private (validate-resolution (res uint))
  (if (and (> res u0) (<= res u100))
      (ok true)
      (err ERR-INVALID-RESOLUTION))
)

(define-private (validate-confidence (conf uint))
  (if (and (>= conf u0) (<= conf u100))
      (ok true)
      (err ERR-INVALID-CONFIDENCE))
)

(define-private (validate-data-source (source (string-utf8 100)))
  (if (and (> (len source) u0) (<= (len source) u100))
      (ok true)
      (err ERR-INVALID-DATA-SOURCE))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-default-threshold (new-threshold uint))
  (begin
    (try! (validate-threshold new-threshold))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set default-threshold new-threshold)
    (ok true)
  )
)

(define-public (set-alert-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set alert-fee new-fee)
    (ok true)
  )
)

(define-public (set-oracle-contract (new-oracle principal))
  (begin
    (try! (validate-principal new-oracle))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set oracle-contract new-oracle)
    (ok true)
  )
)

(define-public (set-treasury-contract (new-treasury principal))
  (begin
    (try! (validate-principal new-treasury))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set treasury-contract new-treasury)
    (ok true)
  )
)

(define-public (analyze-data
  (data-hash (buff 32))
  (coordinates (string-utf8 100))
  (loss-percent uint)
  (zone-id uint)
  (severity uint)
  (alert-type (string-utf8 50))
  (fund-amount uint)
  (resolution uint)
  (confidence uint)
  (data-source (string-utf8 100))
)
  (let (
        (next-id (var-get next-alert-id))
        (current-max (var-get max-alerts))
        (authority (var-get authority-contract))
        (threshold (var-get default-threshold))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-ALERTS-EXCEEDED))
    (try! (validate-data-hash data-hash))
    (try! (validate-coordinates coordinates))
    (try! (validate-loss-percent loss-percent))
    (try! (validate-zone-id zone-id))
    (try! (validate-severity severity))
    (try! (validate-alert-type alert-type))
    (try! (validate-fund-amount fund-amount))
    (try! (validate-resolution resolution))
    (try! (validate-confidence confidence))
    (try! (validate-data-source data-source))
    (asserts! (is-eq tx-sender (var-get oracle-contract)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-none (map-get? alerts-by-hash data-hash)) (err ERR-ALERT-ALREADY-EXISTS))
    (asserts! (> loss-percent threshold) (ok u0))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get alert-fee) tx-sender authority-recipient))
    )
    (map-set alerts next-id
      {
        data-hash: data-hash,
        coordinates: coordinates,
        loss-percent: loss-percent,
        timestamp: block-height,
        zone-id: zone-id,
        severity: severity,
        alert-type: alert-type,
        fund-amount: fund-amount,
        status: true,
        resolution: resolution,
        confidence: confidence,
        data-source: data-source
      }
    )
    (map-set alerts-by-hash data-hash next-id)
    (var-set next-alert-id (+ next-id u1))
    (print { event: "alert-triggered", id: next-id, loss-percent: loss-percent })
    (try! (contract-call? (var-get treasury-contract) release-funds zone-id fund-amount))
    (ok next-id)
  )
)

(define-public (update-alert
  (alert-id uint)
  (update-loss-percent uint)
  (update-severity uint)
)
  (let ((alert (map-get? alerts alert-id)))
    (match alert
      a
        (begin
          (asserts! (is-eq tx-sender (var-get oracle-contract)) (err ERR-NOT-AUTHORIZED))
          (try! (validate-loss-percent update-loss-percent))
          (try! (validate-severity update-severity))
          (map-set alerts alert-id
            {
              data-hash: (get data-hash a),
              coordinates: (get coordinates a),
              loss-percent: update-loss-percent,
              timestamp: block-height,
              zone-id: (get zone-id a),
              severity: update-severity,
              alert-type: (get alert-type a),
              fund-amount: (get fund-amount a),
              status: (get status a),
              resolution: (get resolution a),
              confidence: (get confidence a),
              data-source: (get data-source a)
            }
          )
          (map-set alert-updates alert-id
            {
              update-loss-percent: update-loss-percent,
              update-severity: update-severity,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "alert-updated", id: alert-id })
          (ok true)
        )
      (err ERR-ALERT-NOT-FOUND)
    )
  )
)

(define-public (verify-alert (alert-id uint))
  (let ((alert (map-get? alerts alert-id)))
    (match alert
      a (ok a)
      (err ERR-ALERT-NOT-FOUND)
    )
  )
)

(define-public (get-alert-count)
  (ok (var-get next-alert-id))
)

(define-public (check-alert-existence (hash (buff 32)))
  (ok (is-alert-registered hash))
)