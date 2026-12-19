UPDATE auctions a
SET reserve = 100
FROM slots s
WHERE a.slot_id = s.id
  AND s.showcase
  AND a.ends_at IS NULL
  AND a.reserve = 500
  AND NOT EXISTS (
    SELECT 1 FROM bids b
    WHERE b.auction_id = a.id
      AND b.review IN ('approved', 'pending')
  );
