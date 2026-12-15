-- One contact address everywhere: contact@ravindravarma.com.
-- The starter book preview pages mentioned an older address; swap it in place.
-- Only rows that still contain the old address are touched.
UPDATE books SET preview_pages = replace(preview_pages, 'connect@pvsravindravarma.in', 'contact@ravindravarma.com')
  WHERE preview_pages LIKE '%connect@pvsravindravarma.in%';
UPDATE content_items SET body = replace(body, 'connect@pvsravindravarma.in', 'contact@ravindravarma.com')
  WHERE body LIKE '%connect@pvsravindravarma.in%';
