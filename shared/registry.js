/**
 * Site structure: sections, categories, navigation.
 * Shared by the React app (src/) and the Cloudflare functions (functions/),
 * so menus, URLs, the sitemap and search-engine tags always agree.
 *
 * To add a category, add it here; its page, menu entry and admin option appear automatically.
 * Content types: article | story | book | gallery | quiz | bank | profile | event | video
 */
export const REGISTRY = {
  sections: [
    {
      id: "blogs",
      title: "Blogs",
      label: "COUNSELLING & PERSPECTIVES",
      heading: "Guidance for Every Stage of Life & Work",
      lead: "Counselling insights for parents, students, teens, professionals and organizations — plus perspectives, practical tip series and a little light reading.",
      type: "article",
      noun: [
        "Article",
        "Articles"
      ],
      categories: [
        {
          id: "parenting",
          title: "Parenting",
          desc: "Raising confident, resilient children — communication, discipline, and growing together as a family."
        },
        {
          id: "career-counselling",
          title: "Career Counselling",
          desc: "Choosing streams, courses and careers with clarity; guidance for students and early professionals."
        },
        {
          id: "teen-counselling",
          title: "Teen Counselling",
          desc: "Adolescence, peer pressure, exams, identity and emotional well-being for teens and their parents."
        },
        {
          id: "corporate-counselling",
          title: "Corporate Counselling",
          desc: "Leadership, culture and change — counsel for executives, founders and management teams."
        },
        {
          id: "hr-counselling",
          title: "HR Counselling",
          desc: "Talent, retention, performance and people practice for HR professionals and people managers."
        },
        {
          id: "third-cheer-perspective",
          title: "Third Cheer Perspective",
          desc: "Reflective essays offering a distinctive third perspective on life, work and society."
        },
        {
          id: "eight-tips-series",
          title: "Eight Tips Series",
          desc: "Practical advice distilled into eight actionable tips on a single topic."
        },
        {
          id: "jokes-light-reading",
          title: "Jokes & Light Reading",
          desc: "Humour, anecdotes and easy reads to lighten the day."
        }
      ]
    },
    {
      id: "stories",
      title: "Stories",
      label: "STORYTELLING",
      heading: "Stories That Teach, Heal & Inspire",
      lead: "Narratives for children, women, teens and professionals — values, courage and wisdom told through story.",
      type: "story",
      noun: [
        "Story",
        "Stories"
      ],
      categories: [
        {
          id: "children",
          title: "Children Stories",
          desc: "Moral tales and gentle adventures for young readers and bedtime."
        },
        {
          id: "women",
          title: "Women Stories",
          desc: "Stories of strength, resilience and achievement by and about women."
        },
        {
          id: "corporate",
          title: "Corporate Stories",
          desc: "Workplace parables and leadership lessons from the boardroom to the shop floor."
        },
        {
          id: "teen",
          title: "Teen Stories",
          desc: "Coming-of-age stories about friendship, choices and finding your way."
        }
      ]
    },
    {
      id: "publications",
      title: "Reviews & Publications",
      label: "REVIEWS & PUBLICATIONS",
      heading: "Reviews, Research & Thought Leadership",
      lead: "Book reviews, research articles, opinion pieces and long-form thought leadership.",
      type: "article",
      noun: [
        "Publication",
        "Publications"
      ],
      categories: [
        {
          id: "book-reviews",
          title: "Book Reviews",
          desc: "Considered reviews of books on leadership, management, psychology and literature."
        },
        {
          id: "research-articles",
          title: "Research Articles",
          desc: "Research-backed papers and studies on HR, organizations and human behaviour."
        },
        {
          id: "opinion-pieces",
          title: "Opinion Pieces",
          desc: "Commentary on current issues in business, education and society."
        },
        {
          id: "thought-leadership",
          title: "Thought Leadership",
          desc: "Long-form essays and frameworks on the future of work and leadership."
        }
      ]
    },
    {
      id: "books",
      title: "Books",
      label: "THE LIBRARY",
      heading: "Books by Mr. PVS Ravindra Varma",
      lead: "Published titles, upcoming releases, book series and works in progress.",
      type: "book",
      noun: [
        "Book",
        "Books"
      ],
      categories: [
        {
          id: "published",
          title: "Published Books",
          desc: "Titles available now in print and digital editions."
        },
        {
          id: "upcoming",
          title: "Upcoming Books",
          desc: "Forthcoming titles and release announcements."
        },
        {
          id: "series",
          title: "Book Series",
          desc: "Multi-volume collections and themed series."
        },
        {
          id: "drafts",
          title: "Draft Books",
          desc: "Manuscripts in progress — early previews and working chapters."
        }
      ]
    },
    {
      id: "quiz",
      title: "Quiz",
      label: "QUIZ PLATFORM",
      heading: "Test Your Knowledge",
      lead: "Themed quizzes across film, sports, science, mythology, literature and current affairs — backed by a growing question bank.",
      type: "quiz",
      noun: [
        "Quiz",
        "Quizzes"
      ],
      categories: [
        {
          id: "question-bank",
          title: "Question Bank",
          desc: "Practise from the master bank of questions across every category.",
          type: "bank"
        },
        {
          id: "bumper",
          title: "Bumper Quiz",
          desc: "Mixed-category mega rounds drawn from the full question bank."
        },
        {
          id: "film",
          title: "Film Quiz",
          desc: "Cinema from Tollywood to Hollywood — stars, songs, directors and classics."
        },
        {
          id: "children",
          title: "Children Quiz",
          desc: "Fun, age-appropriate general knowledge for young learners."
        },
        {
          id: "corporate",
          title: "Corporate Quiz",
          desc: "Business, management and HR concepts for professionals and teams."
        },
        {
          id: "sports",
          title: "Sports Quiz",
          desc: "Cricket, Olympics, football and sporting legends."
        },
        {
          id: "science",
          title: "Science Quiz",
          desc: "Physics, chemistry, biology, space and technology."
        },
        {
          id: "current-affairs",
          title: "Current Affairs Quiz",
          desc: "A new edition every month on national and world events.",
          monthly: true
        },
        {
          id: "global",
          title: "Global Quiz",
          desc: "World geography, capitals, cultures and international affairs."
        },
        {
          id: "telugu-literature",
          title: "Telugu Literature Quiz",
          desc: "Poets, classics and milestones of Telugu literature."
        },
        {
          id: "hindu-mythology",
          title: "Hindu Mythology Quiz",
          desc: "The Ramayana, Mahabharata, Puranas and their characters."
        }
      ]
    },
    {
      id: "knowledge",
      title: "Knowledge & Development",
      label: "KNOWLEDGE & PROFESSIONAL DEVELOPMENT",
      heading: "Learn, Grow & Lead",
      lead: "Guides, frameworks and resources for HR practitioners, job seekers and professionals building their careers.",
      type: "article",
      noun: [
        "Resource",
        "Resources"
      ],
      categories: [
        {
          id: "hr-analytics",
          title: "HR Analytics",
          desc: "People data, metrics and dashboards for evidence-based HR decisions."
        },
        {
          id: "interview-skills",
          title: "Interview Skills",
          desc: "Preparing for, performing in and conducting great interviews."
        },
        {
          id: "corporate-training",
          title: "Corporate Training",
          desc: "Training programmes, workshop outlines and facilitation guides."
        },
        {
          id: "learning-resources",
          title: "Learning Resources",
          desc: "Reading lists, templates, checklists and toolkits."
        },
        {
          id: "professional-development",
          title: "Professional Development",
          desc: "Skills, habits and career growth for working professionals."
        }
      ]
    },
    {
      id: "gallery",
      title: "Gallery",
      label: "GALLERY",
      heading: "Moments & Visual Stories",
      lead: "Photos from Rotary, community and industry events, plus leadership quotes, creatives and inspirational visuals.",
      type: "gallery",
      noun: [
        "Visual",
        "Visuals"
      ],
      categories: [
        {
          id: "events",
          title: "Events & Moments",
          desc: "Photos from Rotary, community and industry events."
        },
        {
          id: "leadership-quotes",
          title: "Leadership Quotes",
          desc: "Quote cards on leadership, people and purpose."
        },
        {
          id: "marketing-visuals",
          title: "Marketing Visuals",
          desc: "Campaign visuals, posters and brand artwork."
        },
        {
          id: "social-media-creatives",
          title: "Social Media Creatives",
          desc: "Post and story creatives for social platforms."
        },
        {
          id: "inspirational-content",
          title: "Inspirational Content",
          desc: "Motivational visuals and thoughts for the day."
        },
        {
          id: "copywriting-samples",
          title: "Copywriting Samples",
          desc: "Taglines, ad copy and brand writing samples."
        }
      ]
    },
    {
      id: "videos",
      title: "Videos",
      label: "KEYNOTES & BROADCAST MEDIA",
      heading: "Keynote Addresses, Panels & Masterclasses",
      lead: "Watch Mr. PVS Ravindra Varma address leadership summits, industry conclaves, TV broadcasts and executive masterclasses.",
      type: "video",
      noun: [
        "Video",
        "Videos"
      ],
      categories: [
        {
          id: "keynotes",
          title: "Keynote Addresses",
          desc: "Conference and summit keynotes."
        },
        {
          id: "panels",
          title: "Industry Panels",
          desc: "Panel discussions at CII, NHRDN and industry forums."
        },
        {
          id: "tv",
          title: "TV Broadcasts",
          desc: "Television features and interviews."
        },
        {
          id: "masterclasses",
          title: "Executive Masterclasses",
          desc: "Workshops and long-form teaching sessions."
        }
      ]
    },
    {
      id: "community",
      title: "Community",
      label: "SOCIAL & COMMUNITY",
      heading: "Service, Community & Events",
      lead: "Rotary updates, community initiatives and upcoming events and announcements.",
      type: "event",
      noun: [
        "Update",
        "Updates"
      ],
      categories: [
        {
          id: "rotary-updates",
          title: "Rotary Updates",
          desc: "News and service projects from Rotary International District 3150."
        },
        {
          id: "community-activities",
          title: "Community Activities",
          desc: "Social initiatives, youth programmes and volunteer drives."
        },
        {
          id: "events-announcements",
          title: "Events & Announcements",
          desc: "Upcoming talks, workshops, launches and announcements."
        }
      ]
    },
    {
      id: "whoswho",
      title: "Who's Who",
      label: "WHO'S WHO DIRECTORY",
      heading: "Leaders Who Shape Industries",
      lead: "Profiles of business, sports, HR and pharma leaders — biographies, achievements, articles and references.",
      type: "profile",
      noun: [
        "Profile",
        "Profiles"
      ],
      sort: "az",
      categories: [
        {
          id: "business-leaders",
          title: "Business Leaders",
          desc: "Founders, CEOs and entrepreneurs."
        },
        {
          id: "sports-leaders",
          title: "Sports Leaders",
          desc: "Athletes, coaches and sports administrators."
        },
        {
          id: "hr-leaders",
          title: "HR Leaders",
          desc: "CHROs, people leaders and HR thinkers."
        },
        {
          id: "pharma-leaders",
          title: "Pharma Leaders",
          desc: "Leaders in pharmaceuticals, life sciences and healthcare."
        }
      ]
    }
  ],
  nav: [
    {
      label: "Home",
      href: "/"
    },
    {
      label: "About",
      href: "/about"
    },
    {
      label: "Read",
      href: "/blogs",
      groups: [
        "blogs",
        "stories",
        "publications"
      ]
    },
    {
      label: "Books",
      href: "/books",
      groups: [
        "books"
      ]
    },
    {
      label: "Quiz",
      href: "/quiz",
      groups: [
        "quiz"
      ]
    },
    {
      label: "Gallery",
      href: "/gallery"
    },
    {
      label: "Explore",
      href: "/explore",
      groups: [
        "knowledge",
        "videos",
        "community",
        "whoswho"
      ]
    },
    {
      label: "Contact",
      href: "/contact",
      mobileOnly: true
    }
  ],
  corePages: [
    {
      label: "Home",
      href: "/"
    },
    {
      label: "About",
      href: "/about"
    },
    {
      label: "Books",
      href: "/books"
    },
    {
      label: "Blogs",
      href: "/blogs"
    },
    {
      label: "Quiz",
      href: "/quiz"
    },
    {
      label: "Videos",
      href: "/videos"
    },
    {
      label: "Contact",
      href: "/contact"
    },
    {
      label: "Explore",
      href: "/explore"
    }
  ]
};

export const SECTIONS = REGISTRY.sections;
export const section = id => SECTIONS.find(s => s.id === id);
export const category = (sec, id) => (sec ? sec.categories.find(c => c.id === id) : undefined);
export const typeOf = (sec, cat) => (cat && cat.type) || (sec && sec.type);

/** Sections whose entries live in the content_items table (books and quiz have their own tables). */
export const CONTENT_SECTIONS = SECTIONS.filter(s => s.id !== "books" && s.id !== "quiz");
/** Sections with their own purpose-built page instead of the generic section hub. */
export const SPECIAL_HUBS = { blogs: "/blogs", books: "/books", quiz: "/quiz", videos: "/videos" };

export const urls = {
  hub: id => SPECIAL_HUBS[id] || `/${id}`,
  category: (sId, cId) => sId === "quiz" ? `/quiz?topic=${encodeURIComponent(cId)}` : sId === "videos" ? `/videos?c=${encodeURIComponent(cId)}` : sId === "books" ? `/books?c=${encodeURIComponent(cId)}` : `/${sId}/${cId}`,
  item: (sId, cId, slug) => `/${sId}/${cId}/${encodeURIComponent(slug)}`,
  book: slug => `/books/${encodeURIComponent(slug)}`,
  reader: slug => `/read/${encodeURIComponent(slug)}`
};
