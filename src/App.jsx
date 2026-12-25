import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Blogs from './pages/Blogs.jsx';
import Books from './pages/Books.jsx';
import Stories from './pages/Stories.jsx';
import Publications from './pages/Publications.jsx';
import Knowledge from './pages/Knowledge.jsx';
import Community from './pages/Community.jsx';
import Gallery from './pages/Gallery.jsx';
import BookDetail from './pages/BookDetail.jsx';
import Videos from './pages/Videos.jsx';
import Quiz from './pages/Quiz.jsx';
import Explore from './pages/Explore.jsx';
import SectionHub from './pages/SectionHub.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import ItemPage from './pages/ItemPage.jsx';
import NotFound from './pages/NotFound.jsx';

// Loaded only when needed: the page-flip reader and the admin studio
const Reader = lazy(() => import('./pages/Reader.jsx'));
const AdminLogin = lazy(() => import('./admin/Login.jsx'));
const Studio = lazy(() => import('./admin/Studio.jsx'));

const Loading = () => <div className="app-loading" role="status">Loading…</div>;

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/read/:slug?" element={<Reader />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/*" element={<Studio />} />
        {/* Public pages live in their own branch, so the admin area always outranks
            the catch-all section/category/item routes (e.g. /admin/posts/new). */}
        <Route path="*" element={<PublicSite />} />
      </Routes>
    </Suspense>
  );
}

function PublicSite() {
  return (
    <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="blogs" element={<Blogs />} />
          <Route path="books" element={<Books />} />
          <Route path="books/:slug" element={<BookDetail />} />
          <Route path="videos" element={<Videos />} />
          <Route path="quiz" element={<Quiz />} />
          <Route path="explore" element={<Explore />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="stories" element={<Stories />} />
          <Route path="publications" element={<Publications />} />
          <Route path="knowledge" element={<Knowledge />} />
          <Route path="community" element={<Community />} />
          <Route path=":section" element={<SectionHub />} />
          <Route path=":section/:category" element={<CategoryPage />} />
          <Route path=":section/:category/:slug" element={<ItemPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
    </Routes>
  );
}
