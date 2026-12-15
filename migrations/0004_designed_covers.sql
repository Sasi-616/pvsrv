-- The starter book covers and video thumbnails were tiny placeholder images (about 65px wide, with a
-- play button and duration baked in). Clear them so the site shows its designed covers instead.
-- Only the exact starter paths are touched; anything uploaded in the studio is left alone.
UPDATE books SET cover = '' WHERE cover IN (
  '/assets/books/people-before-process.png', '/assets/books/leadership-habit.png',
  '/assets/books/culture-that-lasts.png', '/assets/books/human-advantage.png');

UPDATE content_items SET image = '' WHERE section = 'videos' AND image IN (
  '/assets/videos/video-future-work.jpg', '/assets/videos/video-people-first.jpg',
  '/assets/videos/video-leadership-lessons.jpg');
