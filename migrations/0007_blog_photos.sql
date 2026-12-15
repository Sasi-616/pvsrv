-- Blogs: a sharper photo for each starter article (CC0, StockSnap). Only
-- replaces an empty image or one of the three small original stock pictures,
-- so a picture chosen in the admin is kept.
UPDATE content_items SET image = '/assets/img/blogs/' || slug || '.jpg'
WHERE section = 'blogs'
  AND slug IN ('parenting-resilience', 'growth-mindset', 'leadership-changing-world', 'rotary-ethics',
               'high-performing-teams', 'sme-scaling', 'talent-mobility')
  AND (image IS NULL OR image = '' OR image LIKE '/assets/blogs/%');
